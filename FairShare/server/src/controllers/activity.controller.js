import { asyncHandler } from "../utils/asyncHandler.js";
import { Activity } from "../models/activity.model.js";
import { User } from "../models/user.model.js";
import { ApiResponse } from "../utils/apiResponse.js";

export const getActivityFeed = asyncHandler(async(req, res) => {
    // Find groups the user is part of
    const user = await User.findById(req.user._id);
    const userGroups = user.groups;

    // Fetch activities related to these groups
    const activities = await Activity.find({ group: { $in: userGroups } })
        .populate('actor', 'name username profilePicture')
        .sort({ createdAt: -1 })
        .limit(20);

    return res.status(200).json(new ApiResponse(200, activities, "Activity feed fetched"));
});
