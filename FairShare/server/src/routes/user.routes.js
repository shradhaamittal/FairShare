import {Router} from "express"
import { upload } from "../middlewares/multer.middleware.js";
import { registerUser, loginUser, searchUser, sendFriendRequest, getPendingRequests, respondToRequest, getCurrentUser, logoutUser, getFriends, getDashboardStats, updateProfile, verifyEmail, resendOtp, linkWhatsApp, unlinkWhatsApp} from "../controllers/user.controller.js";
import { inviteUnregisteredUser } from "../controllers/invite.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";


const router=Router();

router.route("/register").post(
    upload.fields([
        {
            name: "profilePicture",
            maxCount: 1
        }
    ]),
    registerUser
)

router.route("/login").post(loginUser)
router.route("/verify-email").post(verifyEmail)
router.route("/resend-otp").post(resendOtp)
router.route("/search/:query").get(verifyJWT,searchUser)
router.route("/send-request").post(verifyJWT, sendFriendRequest)
router.route("/pending-requests").get(verifyJWT, getPendingRequests)
router.route("/respond-request").post(verifyJWT, respondToRequest)
router.route("/invite-unregistered").post(verifyJWT, inviteUnregisteredUser)


router.route("/logout").post(verifyJWT,logoutUser)
router.route("/me").get(verifyJWT,getCurrentUser)
router.route("/friends").get(verifyJWT,getFriends)
router.route("/dashboardStats").get(verifyJWT,getDashboardStats)
router.route("/profile").put(verifyJWT, upload.fields([{ name: "profilePicture", maxCount: 1 }]), updateProfile)
router.route("/link-whatsapp").post(verifyJWT, linkWhatsApp)
router.route("/unlink-whatsapp").post(verifyJWT, unlinkWhatsApp)

export default router