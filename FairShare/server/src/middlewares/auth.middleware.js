import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

export const verifyJWT = asyncHandler(async(req,res,next) => {
    try{
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("bearer ","")
        if(!token){
            throw new ApiError(401,"Unauthorized access!");
        }
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        if(!decodedToken){
            throw new  ApiError(401,"Unauthorized access!")
        }
        const user = await User.findById(decodedToken._id).select("-password")
        if(!user){
            throw new ApiError(401,"User doesn't exist!")
        }
        req.user = user;
        next();
        }catch(err){
            throw new ApiError(401,err?.message || "Invalid access token")
        }
})