import mongoose from "mongoose";

const groupSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    members:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }],
    expenses:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Expense"
    }],
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    }
},{timestamps:true});

export const Group =  mongoose.model("Group", groupSchema);