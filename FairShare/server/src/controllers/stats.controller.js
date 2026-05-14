import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Expense } from "../models/expense.model.js";
import { Split } from "../models/split.model.js";
import { Payment } from "../models/payment.model.js";
import { Group } from "../models/group.model.js";

export const getDashboardCharts = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    // Find all groups the user belongs to
    const userGroups = await Group.find({ members: userId }).select("_id name");
    const groupIds = userGroups.map(g => g._id);

    // ── 1. Monthly Spending Trend (last 6 months) ──────────────────────────────
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlySpending = await Expense.aggregate([
        {
            $match: {
                group: { $in: groupIds },
                paidBy: userId,
                createdAt: { $gte: sixMonthsAgo }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                total: { $sum: "$totalAmount" },
                count: { $sum: 1 }
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlySpendingFormatted = monthlySpending.map(m => ({
        month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
        amount: parseFloat(m.total.toFixed(2)),
        count: m.count
    }));

    // ── 2. Spending by Group (Pie Chart) ─────────────────────────────────────
    const spendingByGroup = await Expense.aggregate([
        {
            $match: {
                group: { $in: groupIds },
                paidBy: userId
            }
        },
        {
            $group: {
                _id: "$group",
                total: { $sum: "$totalAmount" }
            }
        },
        { $sort: { total: -1 } },
        { $limit: 6 }
    ]);

    const groupNameMap = {};
    userGroups.forEach(g => { groupNameMap[g._id.toString()] = g.name; });

    const spendingByGroupFormatted = spendingByGroup.map(g => ({
        name: groupNameMap[g._id.toString()] || "Unknown",
        value: parseFloat(g.total.toFixed(2))
    }));

    // ── 3. You Paid vs You Owe per Month (Bar Chart) ──────────────────────────
    const paidVsOwed = await Split.aggregate([
        {
            $match: {
                user: userId,
                group: { $in: groupIds },
                createdAt: { $gte: sixMonthsAgo }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                totalPaid: { $sum: "$paidAmount" },
                totalOwed: { $sum: "$owedAmount" }
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const paidVsOwedFormatted = paidVsOwed.map(m => ({
        month: `${monthNames[m._id.month - 1]}`,
        paid: parseFloat(m.totalPaid.toFixed(2)),
        owed: parseFloat(m.totalOwed.toFixed(2))
    }));

    // ── 4. Settlement History per Month ──────────────────────────────────────
    const settlementHistory = await Payment.aggregate([
        {
            $match: {
                $or: [{ payerId: userId }, { payeeId: userId }],
                status: "success",
                createdAt: { $gte: sixMonthsAgo }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: "$createdAt" },
                    month: { $month: "$createdAt" }
                },
                totalSettled: { $sum: "$amount" },
                count: { $sum: 1 }
            }
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const settlementFormatted = settlementHistory.map(m => ({
        month: `${monthNames[m._id.month - 1]}`,
        amount: parseFloat(m.totalSettled.toFixed(2)),
        count: m.count
    }));

    // ── 5. Net Balance per Group (Horizontal Bar) ─────────────────────────────
    const netByGroup = await Split.aggregate([
        {
            $match: {
                user: userId,
                group: { $in: groupIds }
            }
        },
        {
            $group: {
                _id: "$group",
                netBalance: { $sum: "$netBalance" }
            }
        },
        { $sort: { netBalance: 1 } }
    ]);

    const netByGroupFormatted = netByGroup.map(g => ({
        name: groupNameMap[g._id.toString()] || "Unknown",
        balance: parseFloat(g.netBalance.toFixed(2))
    }));

    // ── 6. Top Expense Categories (Donut) ────────────────────────────────────
    const categorySpending = await Expense.aggregate([
        {
            $match: {
                group: { $in: groupIds },
                paidBy: userId,
                item: { $exists: true, $ne: null }
            }
        },
        {
            $group: {
                _id: { $toLower: "$item" },
                total: { $sum: "$totalAmount" },
                count: { $sum: 1 }
            }
        },
        { $sort: { total: -1 } },
        { $limit: 7 }
    ]);

    const categoryFormatted = categorySpending
        .filter(c => c._id && c._id.trim() !== "")
        .map(c => ({
            name: c._id.charAt(0).toUpperCase() + c._id.slice(1),
            value: parseFloat(c.total.toFixed(2)),
            count: c.count
        }));

    // ── 7. Summary KPIs ──────────────────────────────────────────────────────
    const kpiData = await Split.aggregate([
        {
            $match: {
                user: userId,
                group: { $in: groupIds }
            }
        },
        {
            $group: {
                _id: null,
                totalPaid: { $sum: "$paidAmount" },
                totalOwed: { $sum: "$owedAmount" },
                netBalance: { $sum: "$netBalance" }
            }
        }
    ]);

    const successPayments = await Payment.aggregate([
        {
            $match: {
                $or: [{ payerId: userId }, { payeeId: userId }],
                status: "success"
            }
        },
        {
            $group: {
                _id: null,
                totalSettled: { $sum: "$amount" },
                count: { $sum: 1 }
            }
        }
    ]);

    const kpis = kpiData[0] || { totalPaid: 0, totalOwed: 0, netBalance: 0 };
    const settlements = successPayments[0] || { totalSettled: 0, count: 0 };

    return res.status(200).json(new ApiResponse(200, {
        kpis: {
            totalEverPaid: parseFloat((kpis.totalPaid || 0).toFixed(2)),
            totalEverOwed: parseFloat((kpis.totalOwed || 0).toFixed(2)),
            netBalance: parseFloat((kpis.netBalance || 0).toFixed(2)),
            totalSettled: parseFloat((settlements.totalSettled || 0).toFixed(2)),
            settlementCount: settlements.count || 0,
            groupCount: userGroups.length
        },
        monthlySpending: monthlySpendingFormatted,
        spendingByGroup: spendingByGroupFormatted,
        paidVsOwed: paidVsOwedFormatted,
        settlementHistory: settlementFormatted,
        netByGroup: netByGroupFormatted,
        categorySpending: categoryFormatted
    }, "Stats fetched successfully"));
});
