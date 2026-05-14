import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import { Group } from "../models/group.model.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/apiResponse.js";
import { Split } from "../models/split.model.js";
import { Expense } from "../models/expense.model.js";
import { Notification } from "../models/notification.model.js";
import { Activity } from "../models/activity.model.js";
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const addExpenseCore = async (req) => {
    console.log("The expense is being addeed!!!");
    
    let shareHolders = req.body.shareHolders || req.body['shareHolders[]'];
    if (!shareHolders) shareHolders = [];
    if (!Array.isArray(shareHolders)) {
        shareHolders = [shareHolders];
    }

    const {groupId, item, paidBy, splitType} = req.body;
    const totalAmount = Number(req.body.totalAmount);

    const expense = await Expense.create({
        group: groupId,
        item,
        totalAmount,
        paidBy,
        splitType
    });
    
    if(splitType === "equal"){
        const splitAmount = totalAmount / shareHolders.length;
        for(let memberId of shareHolders){
            const paid = (memberId.toString() === paidBy.toString()) ? totalAmount : 0;
            const netBalance = paid - splitAmount;
            const split = await Split.create({
                user: memberId,
                expense: expense._id,
                group: groupId,
                owedAmount: splitAmount,
                paidAmount: paid,
                netBalance: netBalance
            });
            expense.splits.push(split._id);
        }
    }
    else{
        for(let memberId of shareHolders){
            const isPayer = (memberId.toString() === paidBy.toString());
            const paid = isPayer ? totalAmount : 0;
            const owed = isPayer ? 0 : totalAmount;
            const netBalance = paid - owed;
            const split = await Split.create({
                user: memberId,
                expense: expense._id,
                group: groupId,
                owedAmount: owed,
                paidAmount: paid,
                netBalance: netBalance
            });
            expense.splits.push(split._id);
        }
    }
    
    await expense.save();
    
    const group = await Group.findByIdAndUpdate(groupId, { $push: { expenses: expense._id } });

    // Notify other group members
    const notifications = shareHolders
        .filter(memberId => memberId.toString() !== req.user._id.toString())
        .map(memberId => ({
            recipient: memberId,
            sender: req.user._id,
            type: 'expense_added',
            message: `added the expense "${item}" in ${group.name}`,
            link: `/group/${groupId}`
        }));
        
    if (notifications.length > 0) {
        await Notification.insertMany(notifications);
    }

    // Add to global Activity Feed
    await Activity.create({
        actor: req.user._id,
        action: `added the expense "${item}" in`,
        targetName: group.name,
        group: group._id
    });

    return expense;
};

const addExpense = asyncHandler(async(req, res)=>{
    const expense = await addExpenseCore(req);
    res.status(200).json(
        new ApiResponse(200, expense, "Expense added successfully!")
    );
})












const recordPayment = asyncHandler(async (req, res) => {
    try {
        const { groupId, payeeId, amount } = req.body;
        const payerId = req.user._id;

        if (!groupId || !payeeId || !amount) {
            throw new ApiError(400, "Group ID, Payee ID, and amount are required");
        }

        const group = await Group.findById(groupId);
        if (!group) throw new ApiError(404, "Group not found");

        const payee = await User.findById(payeeId);
        if (!payee) throw new ApiError(404, "Payee not found");

        // 1. Create a "Payment" Expense
        const expense = await Expense.create({
            group: groupId,
            item: "Payment",
            totalAmount: Number(amount),
            paidBy: payerId,
            splitType: "custom"
        });

        // 2. Map 100% of the cost to the Payee in a Split
        const split = await Split.create({
            user: payeeId,
            expense: expense._id,
            group: groupId,
            owedAmount: Number(amount),
            paidAmount: 0,
            netBalance: -Number(amount)
        });

        expense.splits.push(split._id);
        
        // Also add the payer so the math balances out
        const payerSplit = await Split.create({
            user: payerId,
            expense: expense._id,
            group: groupId,
            owedAmount: 0,
            paidAmount: Number(amount),
            netBalance: Number(amount)
        });
        expense.splits.push(payerSplit._id);
        await expense.save();

        // Add to group expenses
        await Group.findByIdAndUpdate(groupId, { $push: { expenses: expense._id } });

        // 3. Notify the Payee
        await Notification.create({
            recipient: payeeId,
            sender: payerId,
            type: 'settled',
            message: `paid you ₹${amount} in ${group.name}`,
            link: `/group/${groupId}`
        });

        // 4. Log Activity
        await Activity.create({
            actor: payerId,
            action: `recorded a payment of ₹${amount} to`,
            targetName: payee.name || payee.username || "someone",
            group: group._id
        });

        res.status(200).json(new ApiResponse(200, expense, "Payment recorded successfully"));
    } catch(err) {
        console.error("Record Payment Error:", err);
        throw new ApiError(400, err.message || "Cannot record payment!");
    }
});

const extractBillInfo = asyncHandler(async (req, res) => {
    try {
        const file = req.files?.billImage?.[0] || req.files?.billImageUrl?.[0];
        if (!file) {
            throw new ApiError(400, "No bill image provided");
        }

        // Initialize Gemini using the new SDK pattern
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        
        // Convert the multer file buffer to base64
        const imagePart = {
            inlineData: {
                data: file.buffer.toString("base64"),
                mimeType: file.mimetype
            }
        };

        const prompt = `
            Analyze this receipt and extract all the individual line items completely. 
            Do NOT include taxes, tips, or the total at the bottom.
            Return ONLY a raw, perfectly valid JSON array of objects. Do not include markdown blocks like \`\`\`json.
            Each object should strictly have these two keys:
            - 'item' (string): The name of the purchased item.
            - 'amount' (number): The exact numerical cost of that single item.
            Example: [{"item": "Pizza", "amount": 12.99}, {"item": "Coke", "amount": 2.50}]
        `;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [prompt, imagePart]
        });

        console.log(response);
        

        // Clean the text output of any markdown or trailing spaces
        let rawText = response.text.trim();
        if (rawText.startsWith('```json')) {
            rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        } else if (rawText.startsWith('```')) {
            rawText = rawText.replace(/```/g, '').trim();
        }
        
        const extractedItems = JSON.parse(rawText);

        if (!Array.isArray(extractedItems)) {
            throw new ApiError(500, "AI returned invalid format");
        }

        res.status(200).json(new ApiResponse(200, extractedItems, "Bill extracted successfully"));
    } catch(err) {
        console.error("OCR Extraction Error:", err);
        throw new ApiError(500, "Failed to analyze the bill. Please ensure it is legible.");
    }
});

export { addExpense, recordPayment, extractBillInfo }















































