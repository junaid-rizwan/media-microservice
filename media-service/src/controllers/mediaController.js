const logger = require("../utils/logger");
const Media = require("../models/mediaModel");
const { uploadmedia } = require("../utils/cloudinaryUitls");

const uploadMedia = async (req, res) => {
    logger.info("Uploading media");
    try {
        if (!req.file) {
            logger.error("Please upload a file");
            return res.status(400).json({ message: "No file uploaded" });
        }
        const { originalname, mimetype, buffer } = req.file;
        const { userId } = req.user;

        const result = await uploadmedia(req.file);

        const newlycreatedMedia = new Media({
            publicId: result.public_id,
            originalName: originalname,
            mimeType: mimetype,
            url: result.secure_url,
            userId: userId
        })

        await newlycreatedMedia.save();

        logger.info("Media uploaded successfully");

        res.status(201).json({
            message: "Media uploaded successfully",
            media: newlycreatedMedia
        });

    } catch (error) {
        logger.error("Error uploading media", error);
        res.status(500).json({ message: "Failed to upload media" });
    }
}

const getAllmedia = async (req, res) => {
    try {
        const result = await Media.find({});
        res.json({
            result
        })

    } catch (error) {
        logger.error("Error fetching media", error);
        res.status(500).json({ message: "Failed to fetch media" });
    }
}
module.exports = { uploadMedia, getAllmedia };