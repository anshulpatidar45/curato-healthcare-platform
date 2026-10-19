import validator from 'validator'
import bcrypt from 'bcrypt'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken'
import { uploadOnCloudinary } from '../config/cloudinary.js'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import razorpay from 'razorpay'


// API to register User
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body

        if (!name || !email || !password) {
            return res.json({ success: false, message: 'Missing Details' })
        }

        // validating email format
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: 'Enter a valid email' })
        }

        // validating strong password
        if (password.length < 8) {
            return res.json({ success: false, message: 'Enter a strong password' })
        }

        // hashing user password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userData = {
            name,
            email,
            password: hashedPassword
        }

        // save to db
        const newUser = new userModel(userData)

        const user = await newUser.save();

        // adding token 
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET)


        return res.json({
            success: true,
            token
        })


    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API for login user
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.json({ success: false, message: 'Missing Details' })
        }

        // validating email format
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: 'Enter a valid email' })
        }

        const user = await userModel.findOne({ email })

        if (!user) {
            return res.json({ success: false, message: 'User does not exist' })
        }
        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.json({ success: false, message: 'Invalid credentials' })
        }

        // adding token 
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET)
        return res.json({ success: true, token })

    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to get User profile data
const getProfile = async (req, res) => {
    try {
        const userId = req.userId

        const userData = await userModel.findById(userId).select('-password')

        return res.json({ success: true, userData })
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to update user profile
const updateProfile = async (req, res) => {
    try {
        const userId = req.userId
        const { name, phone, address, dob, gender } = req.body
        const imageFile = req.file

        if (!name || !phone || !dob || !gender) {
            return res.json({ success: false, message: 'Data Missing' })
        }

        const updateData = {
            name,
            phone,
            address: JSON.parse(address),
            dob,
            gender
        }

        if (imageFile) {
            const imageUpload = await uploadOnCloudinary(imageFile.path);
            if (imageUpload && imageUpload.secure_url) {
                updateData.image = imageUpload.secure_url;
            }
        }

        await userModel.findByIdAndUpdate(userId, updateData)

        return res.json({ success: true, message: 'Profile Updated' })

    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}


// API to book the appointment
const bookAppointment = async (req, res) => {
    try {
        const userId = req.userId
        const { docId, slotDate, slotTime } = req.body

        const docData = await doctorModel.findById(docId).select('-password')

        if (!docData.available) {
            return res.json({ success: false, message: 'Doctor not available' })
        }

        let slots_booked = docData.slots_booked
        if (slots_booked[slotDate]) {
            if (slots_booked[slotDate].includes(slotTime)) {
                return res.json({ success: false, message: 'Doctor not available' })
            }
            else {
                slots_booked[slotDate].push(slotTime)
            }
        }
        else {
            slots_booked[slotDate] = []
            slots_booked[slotDate].push(slotTime)
        }

        const userData = await userModel.findById(userId).select('-password')

        const docInfo = docData.toObject()
        delete docInfo.slots_booked

        const appointmentData = {
            userId,
            docId,
            slotDate,
            slotTime,
            userData,
            docData,
            amount: docData.fee,
            date: Date.now()
        }
        const newAppointment = new appointmentModel(appointmentData)

        await newAppointment.save()

        // save new slots data in docData
        await doctorModel.findByIdAndUpdate(docId, { slots_booked })

        return res.json({ success: true, message: 'Appointment Booked' })

    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to get user appointments
const listAppointments = async (req, res) => {
    try {
        const userId = req.userId
        const appointments = await appointmentModel.find({ userId })
        return res.json({ success: true, appointments })
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to cancel the appointment
const cancelAppointment = async (req, res) => {
    try {
        const userId = req.userId
        const { appointmentId } = req.body
        const appointmentData = await appointmentModel.findById(appointmentId)

        // verify appointment user
        if (appointmentData.userId !== userId) {
            return res.json({ success: false, message: 'Unauthorised action' })
        }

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

const razorpayInstance = new razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
})

// API to make payment of appointment using rozarpay
const paymentRazorpay = async (req, res) => {
    try {
        const { appointmentId } = req.body
        const appointmentData = await appointmentModel.findById(appointmentId)

        if (!appointmentData || appointmentData.cancelled) {
            return res.json({ success: false, message: 'Appointment cancelled or Not Found' })
        }

        // creating options for razorpay payments

        const options = {
            amount: appointmentData.amount * 100,
            currency: process.env.CURRENCY,
            receipt: appointmentId,
        }

        // creation of an order
        const order = await razorpayInstance.orders.create(options)

        return res.json({ success: true, order })
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message })
    }
}

// API to verify payment of Razorpay
const verifyRazorpay = async (req,res)=>{
    try {
        const { razorpay_order_id } = req.body 
        const orderInfo = await razorpayInstance.orders.fetch(razorpay_order_id)
        // console.log(orderInfo);
        if(orderInfo.status === 'paid'){
            await appointmentModel.findByIdAndUpdate(orderInfo.receipt,{payment:true})
            return res.json({success:true,message:'Payment Successfull'})
        }
        else{
            return res.json({success:false,message:'Payment Failed'})
        }
        
    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message})
    }
}

export { registerUser, loginUser, getProfile, updateProfile, bookAppointment, listAppointments, cancelAppointment, paymentRazorpay, verifyRazorpay }