const logger=require("../utils/logger");
const Media=require("../models/mediaModel");
const {deleteMedia}=require("../utils/cloudinaryUitls");
const handlePostDelete=async(event)=>{
    // console.log("Post deleted",event);
    const {postId,mediaIds}=event;
    try{
        const deletMedia=await Media.find({_id:{$in:mediaIds}});
        for(const media of deletMedia){
            await deleteMedia(media.publicId);
            await Media.findByIdAndDelete(media._id);
            logger.info("Media deleted successfully",media);
        }

    }
    catch(err){
        logger.error("Error deleting post",err);
    }
    
}

module.exports={
    handlePostDelete
}