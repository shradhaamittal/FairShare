import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    action: {
        type: String, // e.g., "created the group", "added an expense", "settled up"
        required: true
    },
    targetName: {
        type: String, // e.g., "Goa Trip", "Dinner"
        required: true
    },
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group"
    }
}, { timestamps: true });

export const Activity = mongoose.model("Activity", activitySchema);
