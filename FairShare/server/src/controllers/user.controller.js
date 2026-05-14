import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import { Group } from "../models/group.model.js";
import { FriendRequest } from "../models/friendRequest.model.js";
import { Notification } from "../models/notification.model.js";
import { sendFriendRequestEmail, sendVerificationEmail } from "../utils/mailer.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/apiResponse.js";

async function generateAccessAndRefreshToken(Id){
    try{
        const user = await User.findById(Id)
        const accessToken = await user.generateAccessToken()
        const refreshToken = await user.generateRefreshToken()
        user.refreshToken = refreshToken
        await user.save(
            {validateBeforeSave: false},
        )
        return {accessToken,refreshToken}
    }catch(err){
        throw new ApiError(401,"Something went wrong while generating the tokes!")
    }
}

const registerUser = asyncHandler(async (req,res)=>{
    const {name,username,email,password} = req.body
    if([username,name,email,password].some(field => field?.trim()=="")){
        throw new ApiError(400,"All fields are required!");
    }
    const existedUser = await User.findOne({
        $or:[
            {username},
            {email}
        ]
    })
    
    if(existedUser){
        throw new ApiError(400,"User already exist with this username or email!")
    }
    const profilePicPath = req.files?.profilePic?.[0]?.path ?? req.files?.profilePicture?.[0]?.path
    let profilePic = null
    if(profilePicPath){
        const uploaded = await uploadOnCloudinary(profilePicPath)
        profilePic = uploaded?.secure_url ?? uploaded?.url ?? null
    }

    // console.log("Working fine till here!");
    

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const user = await User.create({
        name,
        username: username.toLowerCase(),
        email,
        password,
        ...(profilePic && { profilePicture: profilePic }),
        verificationToken: otp,
        verificationTokenExpires
    })

    await sendVerificationEmail(email, otp);

    const createdUser = await User.findById(user._id).select(
        "-password -verificationToken -verificationTokenExpires"
    )
    
    if(!createdUser){
        throw new ApiError(400,"The user cannot be created!")
    }

    res.status(200).json(
        new ApiResponse(
            200,
            { email: user.email },
            "Verification email sent! Please check your inbox."
        )
    )
})

const loginUser = asyncHandler(async(req,res)=>{
    const {username="",email="",password=""} = req.body
    if(!password){
        throw new ApiError(401,"Password is required!")
    }
    if(username=="" && email==""){
        throw new ApiError(401,"Either email or username required!")
    }
    const identifier = username || email;
    const user = await User.findOne({
        $or:[
            {username: identifier.toLowerCase()},
            {email: identifier}
        ]
    })
    if(!user){
        throw new ApiError(401,"No user exists corresponding to these credentials!")
    }

    if (!user.isVerified) {
        throw new ApiError(403, "Please verify your email address to proceed login.");
    }

    const checkPassword = await user.isPasswordCorrect(password)
    if(!checkPassword){
        throw new ApiError(401,"Password incorrect!")
    }
    
    const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const isProd = process.env.NODE_ENV === "production";
    const options = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax"
    }

    res.status(200)
    .cookie("accessToken", accessToken,options)
    .cookie("refreshToken", refreshToken,options)
    .json(
        new ApiResponse(
            200,
            loggedInUser,
            "loggedin successfully!"
        )
    )
})

const searchUser = asyncHandler(async(req,res)=>{
    const {query} = req.params;
    // Allow searching by username OR email
    const users = await User.aggregate([
        {
            $match: {
                $or: [
                    { username: { $regex: `^${query}`, $options: "i" } },
                    { email: { $regex: `^${query}`, $options: "i" } }
                ]
            }
        },
        {
            $project: {
                _id: 1,
                username: 1,
                name: 1,
                email: 1,
                profilePicture: 1
            }
        }
    ]);
    res.status(200).json(new ApiResponse(200, users, "Users found successfully!"));
})

const sendFriendRequest = asyncHandler(async(req,res)=>{
    const { friendId } = req.body;
    const sender = await User.findById(req.user._id);
    const receiver = await User.findById(friendId);

    if (!receiver) throw new ApiError(404, "User not found!");
    
    // Check if they are already friends
    if (sender.friends.includes(friendId)) {
        return res.status(400).json(new ApiResponse(400, null, "You are already friends text"));
    }

    // Check if a pending request already exists in either direction
    const existingReq = await FriendRequest.findOne({
        $or: [
            { sender: sender._id, receiver: receiver._id, status: 'pending' },
            { sender: receiver._id, receiver: sender._id, status: 'pending' }
        ]
    });

    if (existingReq) {
        return res.status(400).json(new ApiResponse(400, null, "A pending request already exists between you two"));
    }

    await FriendRequest.create({
        sender: sender._id,
        receiver: receiver._id
    });

    // Send email without blocking the API response
    sendFriendRequestEmail(receiver.email, sender.name || sender.username);

    // Create In-App Notification
    await Notification.create({
        recipient: receiver._id,
        sender: sender._id,
        type: 'friend_request',
        message: `${sender.name || sender.username} sent you a friend request.`,
        link: '/friends'
    });

    return res.status(200).json(new ApiResponse(200, null, "Friend request sent successfully!"));
});

const getPendingRequests = asyncHandler(async(req, res)=>{
    const requests = await FriendRequest.find({ receiver: req.user._id, status: 'pending' })
        .populate('sender', 'name username profilePicture email');
    return res.status(200).json(new ApiResponse(200, requests, "Pending requests fetched!"));
});

const respondToRequest = asyncHandler(async(req, res)=>{
    const { requestId, action } = req.body; // action: 'accept' | 'reject'
    
    const request = await FriendRequest.findById(requestId);
    if (!request) throw new ApiError(404, "Request not found!");
    
    if (request.receiver.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You can only respond to your own requests!");
    }
    
    if (action === 'accept') {
        const sender = await User.findById(request.sender);
        const receiver = await User.findById(request.receiver);
        
        if (!sender.friends.includes(receiver._id)) sender.friends.push(receiver._id);
        if (!receiver.friends.includes(sender._id)) receiver.friends.push(sender._id);
        
        await sender.save({ validateBeforeSave: false });
        await receiver.save({ validateBeforeSave: false });
        
        request.status = 'accepted';
        await request.save();

        // Notify the original sender that their request was accepted
        await Notification.create({
            recipient: sender._id,
            sender: receiver._id,
            type: 'friend_accepted',
            message: `${receiver.name || receiver.username} accepted your friend request!`,
            link: '/friends'
        });
        
        return res.status(200).json(new ApiResponse(200, null, "Friend request accepted!"));
    } else if (action === 'reject') {
        request.status = 'rejected';
        await request.save();
        return res.status(200).json(new ApiResponse(200, null, "Friend request rejected!"));
    } else {
        throw new ApiError(400, "Invalid action!");
    }
});




const getCurrentUser = asyncHandler(async(req, res) => {
    const user = await User.findById(req.user._id).select("-password -refreshToken").populate("friends", "name username email profilePicture");
    return res.status(200).json(new ApiResponse(200, user, "User fetched successfully"));
});

const logoutUser = asyncHandler(async(req, res) => {
    await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } });
    const isProd = process.env.NODE_ENV === "production";
    const options = { httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax" };
    return res.status(200).clearCookie("accessToken", options).clearCookie("refreshToken", options).json(new ApiResponse(200, {}, "Logged out successfully"));
});

const getFriends = asyncHandler(async(req, res) => {
    const user = await User.findById(req.user._id).populate("friends", "name username email profilePicture");
    return res.status(200).json(new ApiResponse(200, user.friends, "Friends fetched successfully"));
});

const getDashboardStats = asyncHandler(async(req, res) => {
    const { Split } = await import("../models/split.model.js");
    const splits = await Split.aggregate([
        { $match: { user: req.user._id } }
    ]);

    let totalOwedToYou = 0;
    let youOweOthers = 0;

    for (const split of splits) {
        if (split.netBalance > 0) {
            totalOwedToYou += split.netBalance;
        } else if (split.netBalance < 0) {
            youOweOthers += Math.abs(split.netBalance);
        }
    }

    return res.status(200).json(new ApiResponse(200, { totalOwedToYou, youOweOthers }, "Dashboard stats fetched successfully"));
});

const updateProfile = asyncHandler(async(req, res) => {
    try {
        const { name, email } = req.body;
        const user = await User.findById(req.user._id);

        if (!user) {
            throw new ApiError(404, "User not found");
        }

        if (name) user.name = name;
        if (email) user.email = email;

        const profilePicPath = req.files?.profilePicture?.[0]?.path;
        if (profilePicPath) {
            const uploaded = await uploadOnCloudinary(profilePicPath);
            if (uploaded?.secure_url || uploaded?.url) {
                user.profilePicture = uploaded.secure_url || uploaded.url;
            }
        }

        await user.save({ validateBeforeSave: false });

        const updatedUser = await User.findById(req.user._id).select("-password -refreshToken").populate("friends", "name username email profilePicture");

        return res.status(200).json(new ApiResponse(200, updatedUser, "Profile updated successfully"));
    } catch(err) {
        console.error("Profile Update Error:", err);
        throw new ApiError(500, err.message || "Failed to update profile");
    }
});

const verifyEmail = asyncHandler(async(req, res) => {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
        throw new ApiError(400, "Email and OTP are required");
    }

    const user = await User.findOne({ email });
    if (!user) throw new ApiError(404, "User not found");

    if (user.isVerified) {
        throw new ApiError(400, "Email is already verified");
    }

    if (user.verificationToken !== otp) {
        throw new ApiError(400, "Invalid Verification Code");
    }

    if (new Date() > user.verificationTokenExpires) {
        throw new ApiError(400, "Verification Code has expired. Please register again.");
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save({ validateBeforeSave: false });

    // Instantly log them in directly after verifying
    const {accessToken,refreshToken} = await generateAccessAndRefreshToken(user._id)
    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const isProd = process.env.NODE_ENV === "production";
    const options = {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax"
    }

    res.status(200)
    .cookie("accessToken", accessToken,options)
    .cookie("refreshToken", refreshToken,options)
    .json(
        new ApiResponse(
            200,
            loggedInUser,
            "Email verified successfully! Welcome aboard."
        )
    )
});

const resendOtp = asyncHandler(async(req, res) => {
    const { email } = req.body;
    if (!email) throw new ApiError(400, "Email is required");

    const user = await User.findOne({ email });
    if (!user) throw new ApiError(404, "Wait! We don't have an account with that email.");

    if (user.isVerified) throw new ApiError(400, "This account is already verified. You can simply log in.");

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationToken = otp;
    user.verificationTokenExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await user.save({ validateBeforeSave: false });

    await sendVerificationEmail(user.email, otp);

    res.status(200).json(new ApiResponse(200, null, "A new verification code has been sent to your email."));
});

const linkWhatsApp = asyncHandler(async(req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
        throw new ApiError(400, "Phone number is required");
    }

    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, "User not found");

    const existingUser = await User.findOne({ phoneNumber });
    if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        throw new ApiError(400, "This phone number is already linked to another account");
    }

    // Usually you'd want to format/sanitize the phone number first using a library or Regex, e.g., mapping local number to international format, but we'll accept as is for now depending on frontend input.
    user.phoneNumber = phoneNumber;
    user.whatsappLinked = true;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json(new ApiResponse(200, { phoneNumber: user.phoneNumber, whatsappLinked: user.whatsappLinked }, "WhatsApp linked successfully"));
});

const unlinkWhatsApp = asyncHandler(async(req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(404, "User not found");

    user.phoneNumber = undefined;
    user.whatsappLinked = false;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json(new ApiResponse(200, { whatsappLinked: false }, "WhatsApp unlinked successfully"));
});

export {registerUser, loginUser, searchUser, sendFriendRequest, getPendingRequests, respondToRequest, getCurrentUser, logoutUser, getFriends, getDashboardStats, updateProfile, verifyEmail, resendOtp, linkWhatsApp, unlinkWhatsApp}