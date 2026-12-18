import express, { json } from 'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import adminRouter from './routes/adminRoute.js'
import doctorRouter from './routes/doctorRoute.js'
import userRouter from './routes/userRoute.js'
import aiRouter from './routes/aiRoute.js'



// app config
const app = express()
const port = process.env.PORT || 8080
connectDB();


// middleware
app.use(express.json())
app.use(cors())


// api endpoints
app.get('/',(req,res)=>{
    console.log('req aayi');
    
    res.send('API WORKING WELL')
})
app.use('/api/admin',adminRouter)
app.use('/api/doctor',doctorRouter)
app.use('/api/user',userRouter)
app.use("/api/ai",aiRouter);

app.listen(port,()=>console.log('server started on ',port))