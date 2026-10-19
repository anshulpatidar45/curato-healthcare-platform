import multer from "multer";

const storage = multer.diskStorage({
    destination : function(res,file,cb){   // cb : call-back
        cb(null,"./public/temp")
    },
    filename : function(res,file,cb){
        cb(null,file.originalname)
    }
})

const upload = multer({
    storage:storage
})

export default upload