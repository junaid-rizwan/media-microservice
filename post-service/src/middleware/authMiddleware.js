
const logger=require("../utils/logger");


const authMiddleware=(req,res,next)=>{
    const userID=req.headers['x-user-id'];
    if(!userID){
        logger.warn("Unauthorized access attempt",req.headers);
        return res.status(401).json({message:"Unauthorized"})
    }

    const user={userId:userID};
    req.user=user;
    next();

}

module.exports={authMiddleware};
