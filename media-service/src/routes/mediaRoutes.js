const express=require("express");
const multer=require("multer");

const {uploadMedia,getAllmedia}=require("../controllers/mediaController");
const {authMiddleware}=require("../middleware/authMiddleware");
const logger=require("../utils/logger");

const router=express.Router();

//configure multer for file upload

const upload=multer({
    storage:multer.memoryStorage(),
    limits:{
        fileSize:1024*1024*5
    }
}).single("file");

router.post("/upload",authMiddleware,(req,res,next)=>{
    upload(req,res,function(err){
        if(err instanceof multer.MulterError){
            logger.error("Multer error",err);
            return res.status(500).json({message:"Failed to upload media"});
        }
        else if(err){
            logger.error("Upload error",err);
            return res.status(500).json({message:"Failed to upload media"});
        }
        if(!req.file){
            logger.error("No file uploaded");
            return res.status(400).json({message:"No file uploaded"});
        }
        next();
    })
},uploadMedia);
router.get("/get",authMiddleware,getAllmedia);

module.exports=router;
