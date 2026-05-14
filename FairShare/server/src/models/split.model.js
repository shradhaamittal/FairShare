import mongoose from "mongoose";

const splitSchema=new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    expense:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Expense",
        required:true
    },
    group:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Group",
        required:true
    },
    owedAmount:{
        type:Number,
        required:true
    },
    paidAmount:{
        type:Number,
        required:true
    },
    netBalance:{
        type:Number,
        required:true
    }
},{timestamps:true});

export const Split = mongoose.model("Split", splitSchema);