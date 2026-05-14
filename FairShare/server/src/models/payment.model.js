import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
    {
        orderId: {
            type: String,
            required: true,
            unique: true,
        },
        groupId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Group",
            required: true,
        },
        payerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        payeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        amount: {
            type: Number,
            required: true,
        },
        // Status lifecycle: pending → success | failed
        status: {
            type: String,
            enum: ["pending", "success", "failed"],
            default: "pending",
        },
        // Populated on success by the dummy gateway
        gatewayRef: {
            type: String,
            default: null,
        },
        // Store failure reason if declined
        failureReason: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

export const Payment = mongoose.model("Payment", paymentSchema);
