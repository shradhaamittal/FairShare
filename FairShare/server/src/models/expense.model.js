import mongoose from "mongoose";

const expenseSchema=new mongoose.Schema({
    group:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Group",
        required:true
    },
    billImageUrl:{
        type:String,
    },
    item:{
        type:String,
    },
    totalAmount:{
        type:Number,
        required:true
    },
    paidBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    splitType:{
        type:String,
        enum:["equal", "settlement", "custom"],
        required:true
    },
    splits:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Split"
    }]
},{timestamps:true});

export const Expense = mongoose.model("Expense", expenseSchema);