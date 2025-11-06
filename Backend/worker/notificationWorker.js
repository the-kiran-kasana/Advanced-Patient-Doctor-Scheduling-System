// worker/notificationWorker.js
require('dotenv').config();
const { connectRabbit } = require("../config/rabbitmq");
const { reminderQueue } = require("../config/scheduler");
const nodemailer = require("nodemailer");
const userModel = require("../models/user.model"); // if need to re-check preferences
const mongoose = require("mongoose");

// ensure your DB connection if worker needs DB
const DB = process.env.MONGO_URI || "mongodb://localhost:27017/yourdb";
mongoose.connect(DB, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log("Worker connected to MongoDB"))
  .catch(err => console.error("Worker MongoDB err:", err));

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GOOGLE_APP_EMAIL,
    pass: process.env.GOOGLE_APP_PASSWORD
  }
});

async function start() {
  const channel = await connectRabbit();

  console.log("Worker: waiting for rabbitmq messages...");
  channel.consume("notifications", async (msg) => {
    if (!msg) return;
    try {
      const payload = JSON.parse(msg.content.toString());
      console.log("Worker got message:", payload.type, payload);

      // Optionally verify user prefs from DB before sending
      const user = await userModel.findById(payload.userId);

      if (user && user.notificationPreferences && !user.notificationPreferences.enabled) {
        console.log("User has disabled notifications. Acking without sending.");
        channel.ack(msg);
        return;
      }

      // Compose email depending on payload.type
      let subject, html;
      if (payload.type === "confirmation") {
        subject = "Appointment Confirmation - Patient-Doctor Scheduling System";
        html = `
          <p>Dear ${payload.username},</p>
          <p>You have successfully booked your <b>${payload.appointmentType}</b> appointment.</p>
          <p><b>Appointment Date:</b> ${new Date(payload.BookDate).toLocaleString()}</p>
          <p>Thank you for using Patient-Doctor Scheduling System!</p>
        `;
      } else if (payload.type === "reminder") {
        subject = "Appointment Reminder - Patient-Doctor Scheduling System";
        html = `
          <p>Dear ${payload.username},</p>
          <p>This is a reminder for your upcoming <b>${payload.appointmentType}</b> appointment.</p>
          <p><b>Appointment Date:</b> ${new Date(payload.BookDate).toLocaleString()}</p>
          <p>If you need to reschedule, please login to your account.</p>
        `;
      } else {
        // other types...
        subject = payload.subject || "Notification";
        html = payload.html || JSON.stringify(payload);
      }

      const info = await transporter.sendMail({
        from: `"Patient-Doctor App" <${process.env.GOOGLE_APP_EMAIL}>`,
        to: payload.email,
        subject,
        html
      });

      console.log("Email sent:", info.messageId);
      channel.ack(msg);
    } catch (err) {
      console.error("Worker processing error:", err);
      // optional: do not ack to allow retry or move to dead letter
      channel.nack(msg, false, false); // reject and discard; tune as needed
    }
  }, { noAck: false });

  // Also process Bull reminderQueue (optional: we used Bull to schedule jobs that publish to Rabbit)
  reminderQueue.process(async (job) => {
    try {
      const payload = job.data;
      // before sending, check user's prefs
      const user = await userModel.findById(payload.userId);
      if (user && user.notificationPreferences && !user.notificationPreferences.enabled) {
        console.log("User disabled notifications - skipping reminder");
        return Promise.resolve();
      }

      // publish to rabbitmq (so same flow used) or send directly from here
      await channel.sendToQueue("notifications", Buffer.from(JSON.stringify({
        ...payload,
        type: "reminder"
      })), { persistent: true });

      console.log("Scheduled reminder pushed to rabbitmq for", payload.email);
      return Promise.resolve();
    } catch (err) {
      console.error("Error processing reminder job:", err);
      throw err;
    }
  });

  reminderQueue.on("failed", (job, err) => {
    console.error("Reminder job failed:", job.id, err);
  });
}

start().catch(err => console.error("Worker start error:", err));
