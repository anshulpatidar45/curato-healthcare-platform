import { v2 as cloudinary } from "cloudinary";
import fs from 'fs'



const uploadOnCloudinary = async (localFilePath)=>{
    try { 
        cloudinary.config({
            cloud_name : process.env.CLOUDINARY_CLOUD_NAME,
            api_key : process.env.CLOUDINARY_API_KEY,
            api_secret : process.env.CLOUDINARY_API_SECRET
        });

        if(!localFilePath)return null;
        // uploading the file
        const response = await cloudinary.uploader.upload(localFilePath,{resource_type : 'auto'})
        // console.log('File is Uploaded Successfully',response.url);
        fs.unlinkSync(localFilePath)
        return response;
    } catch (error) {
        // console.error("Cloudinary Upload Error:", error);
        if (fs.existsSync(localFilePath))fs.unlinkSync(localFilePath) // Remove the file from localStorage
        return null;
    }
}

export { uploadOnCloudinary }