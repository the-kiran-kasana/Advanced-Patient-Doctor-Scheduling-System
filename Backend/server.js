const express = require("express");
const {connectDB} = require("./config/db")
const {connectRabbit , closeRabbit} = require("./config/RabbitMQ")
const {authRoutes} = require("./routes/auth.route");
const {feedbackRoutes} = require("./routes/feedback.route");
const {AppointmentRoutes} = require("./routes/appointment.route");
const redis = require("./config/redis")
const amqp = require("amqplib");
const cors = require("cors");
const PORT = process.env.PORT;
require('dotenv').config()
const app = express();


connectDB();
connectRabbit();
//closeRabbit();
app.use(cors());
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