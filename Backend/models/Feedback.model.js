const mongoose = require("mongoose")

const FeedbackSchema = new mongoose.Schema({

        review: {type:String,required:true},
        feedbackDate : {type:Date , required:true},
        rating:{type:Number,required:true},
        userId: { type:mongoose.Schema.Types.ObjectId , ref:"User" }
})

const FeedbackModel = mongoose.model("Feedbacks" , FeedbackSchema)

module.exports = FeedbackModel;