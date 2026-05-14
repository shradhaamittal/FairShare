import {Router} from "express"
import { upload } from "../middlewares/multer.middleware.js";
import { addExpense, recordPayment, extractBillInfo } from "../controllers/expense.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import multer from "multer";

// Create a fast memory storage multer strictly for feeding the image to Gemini without saving it to disk
const uploadBuffer = multer({ storage: multer.memoryStorage() });


const router=Router();


router.route("/addExpense").post(
    upload.fields([
        {
            name:"billImageUrl",
            maxCount: 1
        }
    ]),
    verifyJWT,addExpense
)

router.route("/record-payment").post(
    verifyJWT, recordPayment
)

router.route("/extract-bill").post(
    verifyJWT,
    uploadBuffer.fields([{ name: "billImage", maxCount: 1 }]),
    extractBillInfo
)

export default router;