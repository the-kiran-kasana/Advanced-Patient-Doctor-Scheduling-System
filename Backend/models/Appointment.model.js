const mongoose = require("mongoose")

const AppointmentSchema = new mongoose.Schema({

        AppointmentTypes :{type:String, enum:["in-person" , "telemedicine"], required:true , default:"in-person"},
        BookDate : {type:Date , required:true , default: Date.now},
        cancelAppointment:{type:Boolean , default:true , required:true},
        userId: { type:mongoose.Schema.Types.ObjectId , ref:"User" }
})

const AppointmentModel = mongoose.model("Appointments" , AppointmentSchema)

module.exports = AppointmentModel;