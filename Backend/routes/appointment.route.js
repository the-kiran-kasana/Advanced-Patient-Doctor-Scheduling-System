const express = require("express");
const AppointmentRoutes = express.Router();
const AppointmentModel = require("../models/Appointment.model");
const userModel = require("../models/user.model");
const redis = require("../config/redis")
const nodemailer = require("nodemailer");
const authMiddleware = require("../middleware/auth.middleware");
const { connectRabbit } = require("../config/RabbitMQ");
const { reminderQueue } = require("../config/scheduler");



AppointmentRoutes.post("/Book_Appointment", authMiddleware(["doctor", "patient"]),async (req, res) => {
    try {
      const userId = req.user;
      const user = await userModel.findById(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const newAppointment = await AppointmentModel.create({...req.body, userId, BookDate: req.body.BookDate || new Date() });






      const channel = await connectRabbit();

      const confirmationPayload = {
            type: "confirmation",
            userId: user._id,
            email: user.email,
            username: user.username,
            appointmentId: newAppointment._id,
            appointmentType: newAppointment.AppointmentTypes,
            createdAt: new Date()
      };

       await channel.sendToQueue("notifications", Buffer.from(JSON.stringify(confirmationPayload)), { persistent: true });

       if (user.notificationPreferences && user.notificationPreferences.enabled) {
             // compute delay until reminder time
             const minutesBefore = user.notificationPreferences.minutesBefore || 60; // default 60 min
             const reminderTime = new Date(BookDate.getTime() - minutesBefore * 60 * 1000);
             const now = new Date();

             if (reminderTime > now) {
               // enqueue job to run at reminderTime
               await reminderQueue.add( {
                   type: "reminder",
                   userId: user._id,
                   email: user.email,
                   username: user.username,
                   appointmentId: newAppointment._id,
                   appointmentType: newAppointment.AppointmentTypes,
                   BookDate
                 },
                 { delay: reminderTime.getTime() - now.getTime(), attempts: 3, backoff: 60000 }
               );
             } else {
               // reminder time already passed; optionally send immediate reminder
               await channel.sendToQueue("notifications", Buffer.from(JSON.stringify({ type: "reminder",userId: user._id,  email: user.email, username: user.username, appointmentId: newAppointment._id,  appointmentType: newAppointment.AppointmentTypes, BookDate})), { persistent: true });
             }
           }


      const registerLink = `http://localhost:6060/authRoutes/verify?email=${encodeURIComponent(user.email)}`;

      res.status(200).json({ message: "Appointment booked successfully. Confirmation queued.",  appointment: newAppointment,  emailLink: registerLink });

    } catch (err) {
      console.error("Error in booking appointment:", err);
      res.status(500).json({ msg: "Something went wrong in Appointment" });
    }
  }
);






const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user:process.env.GOOGLE_APP_EMAIL,
    pass:process.env.GOOGLE_APP_PASSWORD,
  },
});





AppointmentRoutes.get("/showAppointment"  , authMiddleware(["doctor"]) , async (req,res) => {
   try{
       const Appointments = await AppointmentModel.find().sort({BookDate : 1});

       if(!Appointments){
         res.status(400).json({ msg: "no Appointments found" });
       }else{
         res.status(200).json({message: "Appointments fetched successfully", Appointments });
       }
   }catch(err){
      res.status(500).json({ msg: "Something went wrong while fetching appointments" });
   }
})



AppointmentRoutes.post("/sendNotification", async (req, res) => {
  try {
    const { email, message } = req.body;
    const channel = await connectRabbit();
    const data = { type: "manual", email, message, time: new Date() };
    await channel.sendToQueue("notifications", Buffer.from(JSON.stringify(data)), { persistent: true });
    console.log("Message sent to queue:", data);
    res.send("Message queued successfully!");
  } catch (err) {
    console.error("sendNotification error:", err);
    res.status(500).json({ msg: "Failed to queue notification" });
  }
});


module.exports = {AppointmentRoutes}