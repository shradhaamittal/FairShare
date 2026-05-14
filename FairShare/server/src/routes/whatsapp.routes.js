import { Router } from "express";
import { verifyWebhook, handleIncomingMessage } from "../controllers/whatsapp.controller.js";

const router = Router();

// GET request for Webhook Verification
router.route("/").get(verifyWebhook);

// POST request for receiving messages
router.route("/").post(handleIncomingMessage);

export default router;
