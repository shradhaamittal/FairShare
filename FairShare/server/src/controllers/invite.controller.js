import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

export const inviteUnregisteredUser = asyncHandler(async(req, res) => {
    const { email } = req.body;
    
    if (!email) {
        throw new ApiError(400, "Email is required");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json(new ApiResponse(400, null, "User is already registered on FairShare"));
    }

    const sender = await User.findById(req.user._id);

    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: `${sender.name || sender.username} invited you to join FairShare! 🚀`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2 style="color: #5b6af0;">You're invited to FairShare!</h2>
                    <p>Hi there,</p>
                    <p><strong>${sender.name || sender.username}</strong> uses FairShare to split expenses and settle up with friends easily.</p>
                    <p>They want you to join them so you can track your shared expenses together without the hassle.</p>
                    <br>
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/register" 
                       style="background: #5b6af0; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                       Create your free account
                    </a>
                    <br><br>
                    <p style="color: #666; font-size: 12px;">FairShare makes splitting bills easy and stress-free.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        return res.status(200).json(new ApiResponse(200, null, "Invitation email sent successfully!"));
    } catch (error) {
        console.error("Failed to send invitation email:", error);
        throw new ApiError(500, "Failed to send invitation email");
    }
});
