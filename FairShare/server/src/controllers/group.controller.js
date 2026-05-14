import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import { Group } from "../models/group.model.js";
import { Split } from "../models/split.model.js";
import { Notification } from "../models/notification.model.js";
import { Activity } from "../models/activity.model.js";
import { ApiResponse } from "../utils/apiResponse.js";


const createGroup =  asyncHandler(async(req,res)=>{
    try{
        const {groupName, members, description} = req.body;
        
        // Frontend sends usernames, so find the users first
        const users = await User.find({ username: { $in: members } });
        const memberIds = users.map(u => u._id);

        const group = await Group.create({
            name:groupName,
            members:memberIds,
            description:description,
            createdBy:req.user._id
        });

        // Add this group to all these users
        await User.updateMany(
            { _id: { $in: memberIds } },
            { $addToSet: { groups: group._id } }
        );

        await Activity.create({
            actor: req.user._id,
            action: "created the group",
            targetName: group.name,
            group: group._id
        });

        return res.status(201).json(new ApiResponse(201, group, "Group created successfully"));
    }catch(err){
        throw new ApiError(400, err?.message || "Cannot create the group!");
    }   
})

const showGroups = asyncHandler(async(req,res)=>{
    try {
        const groups = await Group.find({ members: req.user._id });
        res.status(200).json(new ApiResponse(200, groups, "Groups fetched successfully"));
    } catch(err) {
        throw new ApiError(500, "Cannot fetch groups!");
    }
})

const getGroupDetails = asyncHandler(async(req,res)=>{
    const groupId = req.params.groupId;
    const group = await Group.findById(groupId).populate("expenses").populate("members");
    return res.status(200).json(
        new ApiResponse(200, group, "Group details fetched!")
    );
})

const addMemberToGroup = asyncHandler(async(req,res)=>{
    try{
        const {memberId, groupId} = req.body;
        
        const group = await Group.findById(groupId);
        if (!group) throw new ApiError(404, "Group not found!");

        const user = await User.findById(memberId);
        if (!user) throw new ApiError(404, "User not found!");

        if (group.members.includes(memberId)) {
            return res.status(400).json(new ApiResponse(400, null, "User is already a member of this group"));
        }

        group.members.push(memberId);
        await group.save();

        if (!user.groups.includes(groupId)) {
            user.groups.push(groupId);
            await user.save({ validateBeforeSave: false });
        }

        const inviter = await User.findById(req.user._id);
        
        // Notify the added member
        await Notification.create({
            recipient: memberId,
            sender: req.user._id,
            type: 'group_invited',
            message: `${inviter.name || inviter.username} added you to the group "${group.name}"`,
            link: `/group/${group._id}`
        });

        // Add to Activity Feed
        await Activity.create({
            actor: req.user._id,
            action: `added ${user.name || user.username} to`,
            targetName: group.name,
            group: group._id
        });

        return res.status(200).json(new ApiResponse(200, group, "Member added successfully!"));
    }
    catch(err){
        console.error("Add member error: ", err);
        throw new ApiError(400, "Cannot add member to the group!");
    }
})

const settleGroup = asyncHandler(async(req,res)=>{
    try{
        const groupId = req.params.groupId;

        const splits = await Split.aggregate([
            {
                $match: { group: new mongoose.Types.ObjectId(groupId) }
            },
            {
                $group: {
                    _id: "$user",
                    totalNetBalance: { $sum: "$netBalance" }
                }
            }
        ]);

        const balances = splits.filter(s => Math.abs(s.totalNetBalance) > 0.01);
        
        const debtors = balances.filter(b => b.totalNetBalance < 0).map(b => ({ _id: b._id, amount: -b.totalNetBalance }));
        const creditors = balances.filter(b => b.totalNetBalance > 0).map(b => ({ _id: b._id, amount: b.totalNetBalance }));

        const userIds = balances.map(b => b._id);
        const users = await User.find({ _id: { $in: userIds } });
        const userMap = {};
        users.forEach(u => {
            userMap[u._id.toString()] = u.name || u.username;
        });

        const transactions = [];
        let i = 0, j = 0;

        while(i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];
            
            const amount = Math.min(debtor.amount, creditor.amount);
            
            transactions.push({
                from: debtor._id,
                fromName: userMap[debtor._id.toString()] || "Unknown User",
                to: creditor._id,
                toName: userMap[creditor._id.toString()] || "Unknown User",
                amount: Math.round(amount * 100) / 100
            });
            
            debtor.amount -= amount;
            creditor.amount -= amount;
            
            if (debtor.amount < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }

        const group = await Group.findById(groupId);
        if (group && transactions.length > 0) {
            await Activity.create({
                actor: req.user._id,
                action: "settled up the group",
                targetName: group.name,
                group: group._id
            });
        }

        res.status(200).json(
            new ApiResponse(200, transactions, "Group settled successfully!")
        );
    }catch(err){
        console.error("Settle Group Error:", err);
        throw new ApiError(400, "Cannot settle the group!");
    }
})

const deleteGroup = asyncHandler(async(req,res)=>{
    try{
        const groupId = req.params.groupId;
        const group = await Group.findByIdAndDelete(groupId);
        if (!group) throw new ApiError(404, "Group not found!");
        
        // Cascade delete: Remove all Expenses tied to this group
        const { Expense } = await import("../models/expense.model.js");
        await Expense.deleteMany({ group: groupId });

        // Cascade delete: Remove all Splits tied to this group
        const { Split } = await import("../models/split.model.js");
        await Split.deleteMany({ group: groupId });

        res.status(200).json(
            new ApiResponse(200, group, "Group deleted successfully!")
        );
    }catch(err){
        console.error("Delete Group Error:", err);
        throw new ApiError(400, "Cannot delete the group!");
    }
})






export {createGroup,showGroups,getGroupDetails, addMemberToGroup, settleGroup, deleteGroup}