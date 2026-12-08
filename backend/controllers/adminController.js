import validator from 'validator'
import bcrypt from 'bcrypt'
import doctorModel from '../models/doctorModel.js';
import { uploadOnCloudinary } from '../config/cloudinary.js'
import jwt from 'jsonwebtoken'
import appointmentModel from '../models/appointmentModel.js';
import userModel from '../models/userModel.js';

//  API for adding doctor
const addDoctor = async (req,res)=>{
    try {        
        const {name,email,password,speciality,degree,experience,about,fee,address} = req.body;
        const imageFile = req.file
        
        // validation of fields
        if(!name || !email ||!password || !speciality || !experience || !about || !fee || !address){
            return res.json({success:false , message : "Missing Details"})
        }

        // validate email
        if(!validator.isEmail(email)){
            return res.json({success:false , message : "Please enter a valid email"})
        }

        // validate strong password
        if(password.length < 8){
            return res.json({success:false , message : "Please enter a strong password"})
        }

        // hashing doctor password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password,salt)

        // upload image to cloudinary
        let imageUpload 
        try {
            imageUpload = await uploadOnCloudinary(imageFile.path)
        } catch (error) {
            console.log(error);
            return res.json({success:false,message:'Image Uploadation is Failed'})
        }
        if (!imageUpload) {
            return res.json({ success: false, message: 'Image upload failed. Check terminal.' });
        }
        
        const imageUrl = imageUpload.secure_url;

        // finalize doctors data
        const doctorData = {
            name,
            email,
            // password,
            image : imageUrl,
            password : hashedPassword,
            speciality,
            degree,
            about,
            fee,
            address : JSON.parse(address),
            experience,
            date : Date.now()
        }

        const newDoctor = new doctorModel(doctorData)
        await newDoctor.save()

        return res.json({
            success:true,
            message:'Doctor Added'
        })

    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message})
    }
}

// API for admin login
const loginAdmin = async (req,res)=>{
    try {
        const {email,password} = req.body ;
        if(email===process.env.ADMIN_EMAIL && password===process.env.ADMIN_PASSWORD){
            const token = jwt.sign({email},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRE || '1d'})
            res.json({success:true,token})
        }
        else{
            return res.json({success:false,message:"Incorrect Credential"})
        }
    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message});
    }
}

// API to get all doctors list for admin panel
const allDoctors = async (req,res)=>{
    try {
        const doctors = await doctorModel.find({}).select('-password')

        return res.json({success:true,doctors})

    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message});
    }
}

// API to get all appointments list
const appointmentsAdmin = async (req,res)=>{
    try {
        const appointments = await appointmentModel.find({})
        return res.json({success:true,appointments})

    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message})
    }
}

// API to cancel appointment
const appointmentCancel = async (req, res) => {
    try {
        const { appointmentId } = req.body
        const appointmentData = await appointmentModel.findById(appointmentId)


        await appointmentModel.findByIdAndUpdate(appointmentId, { cancelled: true })

        // releasing doctor slot

        const { docId, slotDate, slotTime } = appointmentData

        const doctorData = await doctorModel.findById(docId)

        let slots_booked = doctorData.slots_booked

        slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)

        await doctorModel.findByIdAndUpdate(docId, { slots_booked })

        return res.json({ success: true, message: 'Appointment Cancelled' })


    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to get dashboard Data for admin Panel
const adminDashboard = async (req,res) => {
    try {
        const doctors = await doctorModel.find({})
        const users = await userModel.find({})
        const appointments = await appointmentModel.find({})

        const dashData = {
            doctors : doctors.length,
            users : users.length,
            patients : appointments.length,
            latestAppointments : appointments.reverse().slice(0,5)
        }

        return res.json({success:true,dashData})

    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

export {addDoctor, loginAdmin, allDoctors, appointmentsAdmin, appointmentCancel, adminDashboard}