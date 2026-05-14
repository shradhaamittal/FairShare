import { asyncHandler } from "../utils/asyncHandler.js";
import { Notification } from "../models/notification.model.js";
import { ApiResponse } from "../utils/apiResponse.js";

export const getNotifications = asyncHandler(async(req, res) => {
    const notifications = await Notification.find({ recipient: req.user._id })
        .populate('sender', 'name username profilePicture')
        .sort({ createdAt: -1 })
        .limit(30);
    
    return res.status(200).json(new ApiResponse(200, notifications, "Notifications fetched successfully"));
});

export const markAsRead = asyncHandler(async(req, res) => {
    const { notificationId } = req.body; // if null, mark all as read
    
    if (notificationId) {
        await Notification.findByIdAndUpdate(notificationId, { isRead: true });
    } else {
        await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    }

    return res.status(200).json(new ApiResponse(200, null, "Notifications marked as read"));
});
