import jwt from 'jsonwebtoken'

// User auth middleware

const authUser = async (req,res,next)=>{
    try {
        const { token } = req.headers ;
        if(!token){
            return res.json({success:false,message:'Not Authorised, Login again'})
        }

        const decodedToken = jwt.verify(token,process.env.JWT_SECRET)

        // this is not working as multer middleware changes the body , so userId can lost 
        // if (!req.body)req.body = {};
        // req.body.userId = decodedToken.id
        
        req.userId = decodedToken.id
        
        next()
        
    } catch (error) {
        console.log(error);
        return res.json({success:false,message:error.message});
    }
}


export default authUser;