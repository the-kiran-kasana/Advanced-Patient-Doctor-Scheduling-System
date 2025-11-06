const express = require("express");
const feedbackRoutes = express.Router();
const FeedbackModel = require("../models/Feedback.model");
const authMiddleware = require("../middleware/auth.middleware");



feedbackRoutes.post("/give_feedback" , authMiddleware(["doctor" ,"patient"]), async (req,res) => {
   try{
       let userId = req.user
       const newFeedback = await FeedbackModel.create({...req.body , userId : req.user});
       res.status(200).json({message : "your successfully give the review , thankyou for feedback" , newFeedback })
   }catch(err){
      res.status(500).json({ msg: "Something went wrong in feedback page" });
   }
})



feedbackRoutes.get("/get_feedback" , authMiddleware(["doctor" ,"patient"]), async (req,res) => {
   try{
       const feedback = await FeedbackModel.find();
       res.status(200).json({message : "your successfully get all the review" , newFeedback })
   }catch(err){
      res.status(500).json({ msg: "Something went wrong in feedback page" });
   }
})



module.exports = {feedbackRoutes}