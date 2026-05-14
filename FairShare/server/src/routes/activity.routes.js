import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { getActivityFeed } from "../controllers/activity.controller.js";

const router = Router();

router.use(verifyJWT);

router.route("/feed").get(getActivityFeed);

export default router;
