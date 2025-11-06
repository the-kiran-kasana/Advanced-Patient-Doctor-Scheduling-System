const express = require("express");
const AppointmentRoutes = express.Router();
const AppointmentModel = require("../models/Appointment.model");
const userModel = require("../models/user.model");
const redis = require("../config/redis")
const nodemailer = require("nodemailer");
const authMiddleware = require("../middleware/auth.middleware");


AppointmentRoutes.post("/Book_Appointment", authMiddleware(["doctor", "patient"]),async (req, res) => {
    try {
      const userId = req.user;
      const user = await userModel.findById(userId);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const newAppointment = await AppointmentModel.create({...req.body, userId, BookDate: req.body.BookDate || new Date() });

      const registerLink = `http://localhost:6060/authRoutes/verify?email=${user.email}`;

      const info = await transporter.sendMail({
        from: `"Patient-Doctor App" <${process.env.GOOGLE_APP_EMAIL}>`,
        to: user.email,
        subject: "Appointment Confirmation - Patient-Doctor Scheduling System",
        html: `
          <p>Dear ${user.username},</p>
          <p>You have successfully booked your <b>${newAppointment.AppointmentTypes}</b> appointment.</p>
          <p><b>Appointment Date:</b> ${newAppointment.BookDate.toDateString()}</p>
          <p>Click the link below for details:</p>
          <a href="${registerLink}" target="_blank">View Appointment</a>
          <p>Thank you for using Patient-Doctor Scheduling System!</p>
        `,
      });

      console.log("Email sent:", info.messageId);

      res.status(200).json({ message: "✅ Appointment booked successfully. Confirmation email sent.", appointment: newAppointment, emailLink: registerLink,});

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






module.exports = {AppointmentRoutes}