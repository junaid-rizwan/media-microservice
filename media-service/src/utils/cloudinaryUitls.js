const cloudinary=require("cloudinary").v2;
const logger=require("../utils/logger");


cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET
})


const uploadmedia=(file)=>{
    return new Promise((resolve,reject)=>{
        const uploadStream=cloudinary.uploader.upload_stream(
            {
                resource_type:"auto"
            },
            (err,result)=>{
                if(err){
                    logger.error("Error uploading media to cloudinary",err);
                    reject(err);
                }
                resolve(result);
            }
        )
        uploadStream.end(file.buffer);
    })
}

const deleteMedia=async(publicId)=>{
    try{
        const result=await cloudinary.uploader.destroy(publicId);
        logger.info("Media deleted from cloudinary",result);
        return result;

    }catch(err){
        logger.error("Error deleting media from cloudinary",err);
        throw err;
    }
}

module.exports={uploadmedia,deleteMedia};
