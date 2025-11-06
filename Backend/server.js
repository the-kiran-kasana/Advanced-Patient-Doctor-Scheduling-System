const express = require("express");
const {connectDB} = require("./config/db")
const {authRoutes} = require("./routes/auth.route");
const {feedbackRoutes} = require("./routes/feedback.route");
const {AppointmentRoutes} = require("./routes/appointment.route");
const redis = require("./config/redis")
const PORT = process.env.PORT;
require('dotenv').config()
const app = express();


connectDB();
app.use(express.json());
app.use("/authRoutes" , authRoutes);
app.use("/feedbackRoutes" , feedbackRoutes);
app.use("/AppointmentRoutes" , AppointmentRoutes);


app.use((req,res) => {
   res.status(404).json({msg : "404 not found"});
})


app.get('/login' , (req,res) => {
    res.status(200).json({msg : "please login again github"});
})


app.listen(PORT , () => {
 console.log("server is running on localhost 6060");
})