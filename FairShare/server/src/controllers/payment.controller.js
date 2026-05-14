import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Payment } from "../models/payment.model.js";
import { Group } from "../models/group.model.js";
import { User } from "../models/user.model.js";
import { processPayment } from "../services/paymentGateway.service.js";
// Reuse the existing expense/split recording logic from expense.controller
import { Expense } from "../models/expense.model.js";
import { Split } from "../models/split.model.js";
import { Notification } from "../models/notification.model.js";
import { Activity } from "../models/activity.model.js";

/**
 * Generates a unique order ID.
 */
const generateOrderId = () =>
    "ORD_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7).toUpperCase();

/**
 * POST /api/v1/payments/create-order
 * Creates a pending payment order in the DB before the user fills card details.
 */
export const createOrder = asyncHandler(async (req, res) => {
    const { groupId, payeeId, amount } = req.body;
    const payerId = req.user._id;

    if (!groupId || !payeeId || !amount) {
        throw new ApiError(400, "groupId, payeeId, and amount are required");
    }

    const group = await Group.findById(groupId);
    if (!group) throw new ApiError(404, "Group not found");

    const payee = await User.findById(payeeId);
    if (!payee) throw new ApiError(404, "Payee not found");

    const orderId = generateOrderId();

    const payment = await Payment.create({
        orderId,
        groupId,
        payerId,
        payeeId,
        amount: Number(amount),
        status: "pending",
    });

    return res.status(201).json(
        new ApiResponse(201, {
            orderId: payment.orderId,
            paymentDocId: payment._id,
            amount: payment.amount,
            payeeName: payee.name || payee.username,
            groupName: group.name,
        }, "Order created. Awaiting payment.")
    );
});

/**
 * POST /api/v1/payments/verify-payment
 * Sends card details to the dummy gateway, and on success records the expense.
 */
export const verifyPayment = asyncHandler(async (req, res) => {
    const { orderId, cardNumber, cardHolder, expiry, cvv } = req.body;

    if (!orderId || !cardNumber || !cardHolder || !expiry || !cvv) {
        throw new ApiError(400, "orderId and full card details are required");
    }

    // Find the pending order
    const payment = await Payment.findOne({ orderId, status: "pending" });
    if (!payment) {
        throw new ApiError(404, "Order not found or already processed");
    }

    // Call the dummy gateway
    const gatewayResult = await processPayment({
        orderId,
        cardNumber,
        cardHolder,
        expiry,
        cvv,
        amount: payment.amount,
    });

    if (!gatewayResult.success) {
        // Log the failure but don't throw — return structured failure response
        payment.status = "failed";
        payment.failureReason = gatewayResult.error;
        await payment.save();

        return res.status(402).json(
            new ApiResponse(402, { orderId, status: "failed" }, gatewayResult.error)
        );
    }

    // ── Payment succeeded ── record the expense & splits ──────────────────────
    const { groupId, payerId, payeeId, amount } = payment;

    const group = await Group.findById(groupId);
    const payee = await User.findById(payeeId);

    // 1. Create a "Payment" expense entry (mirrors existing recordPayment logic)
    const expense = await Expense.create({
        group: groupId,
        item: "Payment",
        totalAmount: Number(amount),
        paidBy: payerId,
        splitType: "custom",
    });

    // 2. Payee split — they were owed this amount, now it's settled
    const payeeSplit = await Split.create({
        user: payeeId,
        expense: expense._id,
        group: groupId,
        owedAmount: Number(amount),
        paidAmount: 0,
        netBalance: -Number(amount),
    });

    // 3. Payer split — they paid
    const payerSplit = await Split.create({
        user: payerId,
        expense: expense._id,
        group: groupId,
        owedAmount: 0,
        paidAmount: Number(amount),
        netBalance: Number(amount),
    });

    expense.splits.push(payeeSplit._id, payerSplit._id);
    await expense.save();

    // 4. Link expense to group
    await Group.findByIdAndUpdate(groupId, { $push: { expenses: expense._id } });

    // 5. Notify the payee
    await Notification.create({
        recipient: payeeId,
        sender: payerId,
        type: "settled",
        message: `paid you ₹${amount} in ${group.name} via payment gateway`,
        link: `/group/${groupId}`,
    });

    // 6. Activity feed
    await Activity.create({
        actor: payerId,
        action: `paid ₹${amount} to`,
        targetName: payee.name || payee.username || "someone",
        group: group._id,
    });

    // 7. Update payment document
    payment.status = "success";
    payment.gatewayRef = gatewayResult.transactionId;
    await payment.save();

    return res.status(200).json(
        new ApiResponse(200, {
            orderId,
            status: "success",
            transactionId: gatewayResult.transactionId,
            expense: expense._id,
        }, "Payment successful! Settlement recorded.")
    );
});
