import mongoose from "mongoose";

const conversationStateSchema = new mongoose.Schema({
    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },
    state: {
        type: String,
        enum: ["IDLE", "WAITING_FOR_GROUP_SELECTION", "WAITING_FOR_CONFIRMATION"],
        default: "IDLE"
    },
    contextData: {
        type: Object, // Store JSON parsed by AI (amount, description, participants)
        default: {}
    },
    expiresAt: {
        type: Date,
        default: () => Date.now() + 15 * 60 * 1000 // 15 minutes TTL
    }
}, { timestamps: true });

// Auto-delete expired documents
conversationStateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ConversationState = mongoose.model("ConversationState", conversationStateSchema);
