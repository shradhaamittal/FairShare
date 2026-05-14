import {Router} from "express"
import { addMemberToGroup, createGroup, showGroups, getGroupDetails, deleteGroup } from "../controllers/group.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { settleGroup } from "../controllers/group.controller.js";


const router=Router();

router.route("/createGroup").post(verifyJWT,createGroup)
router.route("/showGroups").get(verifyJWT,showGroups)
router.route("/addMember").post(verifyJWT,addMemberToGroup)
router.route("/getGroupDetails/:groupId").get(verifyJWT,getGroupDetails)
router.route("/settleGroup/:groupId").get(verifyJWT,settleGroup)
router.route("/deleteGroup/:groupId").get(verifyJWT,deleteGroup)

export default router