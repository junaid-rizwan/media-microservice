const logger=require("../utils/logger");
const jwt=require("jsonwebtoken");

const validateToken=(req,res,next)=>{
    const authHeader=req.headers['authorization'];
    const token =authHeader && authHeader.split(" ")[1];
    if(!token){
        logger.warn("Unauthorized access attempt",req.headers);
        return res.status(401).json({message:"Unauthorized"})
    }
    
    jwt.verify(token,process.env.JWT_SECRET,(err,user)=>{
        if(err){
            logger.warn("invalid token access attempt",req.headers);
            return res.status(429).json({message:"invalid token"})
        }
        req.user=user;
        next();
    })
}

module.exports={validateToken};