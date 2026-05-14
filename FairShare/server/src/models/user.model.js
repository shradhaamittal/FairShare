import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

 const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    username:{
        type:String,
        required:true,
        unique:true
    },
    email: {
        type: String,
        required: true,
    },
    password:{
        type:String,
        required:true
    },
    profilePicture:{
        type:String,
    },
    isVerified:{
        type:Boolean,
        default:false
    },
    verificationToken:{
        type:String,
    },
    verificationTokenExpires:{
        type:Date,
    },
    friends:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }],
    groups:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Group"
    }],
    phoneNumber: {
        type: String,
        unique: true,
        sparse: true
    },
    whatsappLinked: {
        type: Boolean,
        default: false
    },
    refreshToken:{
        type:String,
    }
 },{timestamps:true});

 userSchema.pre("save",async function (next){
    if(!this.isModified("password")) return next;
    this.password = await bcrypt.hash(this.password,10)
    return next;
 })

userSchema.methods.isPasswordCorrect = async function(password){
    return await bcrypt.compare(password,this.password)
}

userSchema.methods.generateAccessToken = function(){
    return jwt.sign(
        {
            _id:this._id,
            email:this.email,
            name:this.name,
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn:process.env.ACCESS_TOKEN_EXPIRY,
        }
    )
}

userSchema.methods.generateRefreshToken = function(){
    return jwt.sign(
        {
            _id:this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn:process.env.REFRESH_TOKEN_EXPIRY,
        }
    )
}

 export const User = mongoose.model("User", userSchema);