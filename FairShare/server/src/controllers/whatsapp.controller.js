import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";

const verifyWebhook = asyncHandler(async (req, res) => {
    // WhatsApp verification logic
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    // Ensure we have a token configured
    const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "fairshare_verify_token_123";

    if (mode && token) {
        if (mode === "subscribe" && token === VERIFY_TOKEN) {
            console.log("WEBHOOK_VERIFIED");
            return res.status(200).send(challenge);
        } else {
            return res.sendStatus(403);
        }
    }
    return res.status(400).send("Bad Request");
});

import { Group } from "../models/group.model.js";
import { parseWhatsAppExpense } from "../services/whatsappAi.service.js";
import { sendWhatsAppReply, sendInteractiveGroupSelection } from "../services/whatsappSender.service.js";

const handleIncomingMessage = asyncHandler(async (req, res) => {
    console.log("🔔 WEBHOOK HIT! Received request from Meta:", JSON.stringify(req.body, null, 2));
    
    try {
        const entry = req.body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;
        const message = value?.messages?.[0];

        // Ensure it's a valid message (ignore status updates)
        if (!message) {
            return res.sendStatus(200); // Always return 200 OK to Meta
        }

        const senderPhone = message.from; // WhatsApp ID
        let textBody = '';

        if (message.type === 'text') {
            textBody = message.text.body;
        } else if (message.type === 'interactive' && message.interactive.type === 'button_reply') {
            textBody = message.interactive.button_reply.id; 
        } else {
            // Ignore unsupported message types for now
            return res.sendStatus(200);
        }

        // 1. Authenticate user by phone number (Allow matching with or without country codes like 91)
        // We use a regex to match the end of the number in case the user didn't type the country code
        const searchRegex = new RegExp(`${senderPhone.slice(-10)}$`);
        const user = await User.findOne({ phoneNumber: { $regex: searchRegex }, whatsappLinked: true }).populate("friends groups");
        
        if (!user) {
            console.log(`Unregistered number: ${senderPhone}`);
            await sendWhatsAppReply(senderPhone, "❌ You haven't linked this WhatsApp number to a FairShare account. Please log in to the web app and link it in your Profile. 🔗");
            return res.sendStatus(200);
        }

        // Handle Interactive Button Replies (Group Selection)
        if (message.type === 'interactive') {
            await handleInteractiveReply(user, senderPhone, textBody);
            return res.sendStatus(200);
        }

        // 2. Pass text to Gemini AI for Parsing
        let parsedData;
        try {
             parsedData = await parseWhatsAppExpense(textBody);
             console.log("Gemini Parsed Data:", parsedData);
        } catch (error) {
            console.log("The error is that the gemini is not able to run properly!!!!");
            
            await sendWhatsAppReply(senderPhone, "🤖 I couldn't clearly understand that expense. Please try phrasing it like: 'I ate dinner for 2500 rupees with John and Mary' 💡");
            return res.sendStatus(200);
        }

        // 3. Friend Validation (Strict Mode)
        const participants = parsedData.participants || [];
        const invalidFriends = [];
        const validFriendIds = [];

        // Check each extracted name against the user's friend list
        const friendMap = new Map();
        user.friends.forEach(f => {
            friendMap.set(f.name.toLowerCase(), f._id);
            friendMap.set(f.username.toLowerCase(), f._id);
        });

        for (const name of participants) {
            const lowerName = name.toLowerCase();
            if (friendMap.has(lowerName)) {
                validFriendIds.push(friendMap.get(lowerName));
            } else {
                invalidFriends.push(name);
            }
        }

        if (invalidFriends.length > 0) {
            await sendWhatsAppReply(senderPhone, `❌ Could not find '${invalidFriends.join(', ')}' in your FairShare friends. Please add them first before logging this expense. 👥`);
            return res.sendStatus(200);
        }

        // Include the payer (sender) in the participants if not already included implicitly
        const uniqueParticipants = [...new Set([...validFriendIds, user._id.toString()])];

        // 4. Group Matching
        // Find existing groups that have EXACTLY these participants
        const userGroups = await Group.find({ _id: { $in: user.groups }, members: { $all: uniqueParticipants, $size: uniqueParticipants.length } });

        // Calculate Payer
        let payerId = user._id.toString();
        if (parsedData.payerName) {
            const payerLower = parsedData.payerName.toLowerCase();
            if (friendMap.has(payerLower)) {
                payerId = friendMap.get(payerLower).toString();
            }
        }

        if (userGroups.length === 1) {
            // Perfect Match - Directly record the expense
            const group = userGroups[0];
            await recordExpenseAndReply(user, senderPhone, group, parsedData, uniqueParticipants, payerId);
        } else {
            // 0 or Multiple matches - Requires User Input via Interactive Buttons
            const expenseCacheId = encodeURIComponent(JSON.stringify({ 
                i: parsedData.item || "whatsapp shortcut", 
                a: parsedData.amount, 
                p: uniqueParticipants,
                payer: payerId
            }));

            await sendInteractiveGroupSelection(senderPhone, userGroups, expenseCacheId);
        }

        res.sendStatus(200);
    } catch (err) {
        console.error("WhatsApp Webhook Error:", err);
        res.sendStatus(500);
    }
});

async function handleInteractiveReply(user, phone, payload) {
    try {
        const data = JSON.parse(payload);
        if (data.action === 'select_group') {
             const group = await Group.findById(data.groupId);
             if(!group) throw new Error("Group not found");
             
             const parsedData = { item: data.i, amount: data.a };
             await recordExpenseAndReply(user, phone, group, parsedData, data.p, data.payer);
        } else if (data.action === 'create_group') {
            // Fetch names of members from database
            const memberUsers = await User.find({ _id: { $in: data.p } }, 'name');
            const memberNames = memberUsers.map(u => u.name.split(' ')[0]).join(', '); // Use first names

            const newGroup = await Group.create({
                name: memberNames || `${data.i} Group`,
                description: "whatsapp related",
                createdBy: user._id,
                members: data.p
            });
            await User.updateMany({ _id: { $in: data.p } }, { $push: { groups: newGroup._id } });
            
            const parsedData = { item: data.i, amount: data.a };
            await recordExpenseAndReply(user, phone, newGroup, parsedData, data.p, data.payer);
        }
    } catch (e) {
        console.error("Interactive Reply Error", e);
        await sendWhatsAppReply(phone, "❌ Failed to process your group selection. ⚠️");
    }
}

async function recordExpenseAndReply(user, phone, group, parsed, participants, payerId) {
    const amount = Number(parsed.amount);
    const { addExpenseCore } = await import("./expense.controller.js"); 
    
    const reqMock = { 
        user: { _id: user._id }, 
        body: { groupId: group._id, item: parsed.item || "whatsapp shortcut", totalAmount: amount, paidBy: payerId, splitType: "equal", shareHolders: participants } 
    };
    
    try {
        await addExpenseCore(reqMock); 
        await sendWhatsAppReply(phone, `✅ Successfully added '${parsed.item}' total ₹${amount} in '${group.name}'. 💸`);
    } catch(err) {
        await sendWhatsAppReply(phone, `❌ Failed to record expense: ${err.message} ⚠️`);
    }
}

export { verifyWebhook, handleIncomingMessage };
