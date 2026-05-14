import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    },
    connectionTimeout: 10000, // Fail after 10s instead of hanging indefinitely
    greetingTimeout: 10000,
    socketTimeout: 10000
});

export const sendFriendRequestEmail = async (receiverEmail, senderName) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: receiverEmail,
            subject: `FairShare: ${senderName} sent you a friend request!`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2 style="color: #5b6af0;">You have a new friend request! 🤝</h2>
                    <p>Hi there,</p>
                    <p><strong>${senderName}</strong> wants to be your friend on FairShare.</p>
                    <p>Log in to your dashboard to review and accept the request to start splitting expenses together!</p>
                    <br>
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/friends" 
                       style="background: #5b6af0; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                       View Request
                    </a>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Friend request email sent to: " + receiverEmail);
        return info;
    } catch (error) {
        console.error("Failed to send email:", error);
        // We don't throw the error so that the API doesn't crash if the email fails
        return null;
    }
};

export const sendVerificationEmail = async (receiverEmail, otp) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: receiverEmail,
            subject: 'FairShare: Verify your email address',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 500px; margin: 0 auto;">
                    <h2 style="color: #5b6af0; text-align: center;">Welcome to FairShare! 🎉</h2>
                    <p style="text-align: center; font-size: 16px;">We're excited to have you on board. To complete your registration, please verify your email address using the code below:</p>
                    <div style="background: #f4f4f5; padding: 15px; border-radius: 8px; text-align: center; margin: 30px 0;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #1e1e1e;">${otp}</span>
                    </div>
                    <p style="text-align: center; color: #666; font-size: 14px;">This code will expire in 15 minutes.</p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("OTP verification email sent to: " + receiverEmail);
        return info;
    } catch (error) {
        console.error("Failed to send OTP email:", error);
        console.log("\n==================================");
        console.log(`[SMTP BLOCKED FALLBACK]`);
        console.log(`Email to: ${receiverEmail}`);
        console.log(`YOUR VERIFICATION CODE IS: ${otp}`);
        console.log("==================================\n");
        return null;
    }
};
