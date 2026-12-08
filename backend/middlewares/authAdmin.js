import jwt from 'jsonwebtoken'

// admin auth middleware

const authAdmin = async (req, res, next) => {
    try {
        const { atoken } = req.headers;
        if (!atoken) {
            return res.json({ success: false, message: 'Not Authorised, Login again' })
        }

        const decodedToken = jwt.verify(atoken, process.env.JWT_SECRET)

        if (decodedToken.email !== process.env.ADMIN_EMAIL) {
            return res.json({ success: false, message: 'Not Authorised, Login again' })
        }
        next()
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: error.message });
    }
}


export default authAdmin;