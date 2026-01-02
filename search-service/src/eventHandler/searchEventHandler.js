const logger = require("../utils/logger");
const Search = require("../models/searchSchema");

const searchEventHandler = async (event) => {
    try {

        const newSearchPost = new Search({
            postId: event.postId,
            userId: event.userId,
            content: event.content,
            createdAt: event.createdAt
        })
        await newSearchPost.save();
        logger.info("Search post saved successfully", newSearchPost);

    }
    catch (error) {
        logger.error("Error in searchEventHandler", error);
    }
}

module.exports = { searchEventHandler };


