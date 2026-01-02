const mongoose=require("mongoose");
const logger=require("../utils/logger");

const connectDB=async()=>{
    try{
        await mongoose.connect(process.env.MONGO_URI)
        logger.info("MongoDB connected")
        // console.log("MongoDB connected")
    }catch(err){
        logger.error("MongoDB connection error",err)
    }
}

module.exports=connectDB