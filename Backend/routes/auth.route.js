const express = require("express");
var jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const authRoutes = express.Router();
const nodemailer = require("nodemailer");
const saltRounds = 10;
require('dotenv').config()
const userModel = require("../models/user.model");




// Signup
authRoutes.post("/signup", async (req, res) => {
  try {
    const { username, email, password,role } = req.body;

    const hash = await bcrypt.hash(password, saltRounds);
    await userModel.create({ username,  email, password: hash , role});
    const registerLink = `http://localhost:6060/authRoutes/verify?email=${email}`;

    const info = await transporter.sendMail({
          from: `"Patient-Doctor App" <${process.env.GOOGLE_APP_EMAIL}>`,
          to: email,
          subject: "Successful Registration - Patient-Doctor Scheduling System",
          html: `
            <p>Dear ${username},</p>
            <p>You have successfully registered on the <b>Patient-Doctor Scheduling System</b>.</p>
            <p>Click the link below to verify your email:</p>
            <a href="${registerLink}" target="_blank">Verify Email</a>
          `,
        });


    res.status(200).json({message : "reset password link sent to the register email" ,  registerLink })
    res.status(200).json({ msg: "Signup success" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Something went wrong in signup" });
  }
});








//// Login
authRoutes.post("/login", async (req, res) => {
  try {
      const { email, password } = req.body;

       const user = await userModel.findOne({ email });
        if (!user) {
          return res.status(404).json({ msg: "User not found" });
        }
         const isMatch = await bcrypt.compare(password, user.password);
         var token = jwt.sign({ userId: user._id ,role : user.role }, process.env.JWT_SECRET_KEY,{ expiresIn: 100000000  } );


        if (!isMatch) {
          return res.status(401).json({ msg: "Invalid credentials" });
        }

    res.status(200).json({ msg: "Login success", user , token});
  } catch (err) {

    res.status(500).json({ msg: "Something went wrong in login" });
  }
});




const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user:process.env.GOOGLE_APP_EMAIL,
    pass:process.env.GOOGLE_APP_PASSWORD,
  },
});


authRoutes.get("/verify", async (req, res) => {
  const { email } = req.query;
  res.send(`<h3>Email ${email} verified successfully!</h3>`);
});




module.exports = { authRoutes };