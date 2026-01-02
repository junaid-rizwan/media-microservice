const logger = require("../utils/logger");
const Search = require("../models/searchSchema");


const searchController = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) {
            return res.status(400).json({ message: "Query parameter is required" });
        }

        const results = await Search.find({
            $text: { $search: query }
        },
            {
                score: { $meta: "textScore" }
            }
        ).sort({ score: { $meta: "textScore" } }).limit(10);
        res.json(results);
    }
    catch (error) {
        logger.error("Error in searchController", error);
        res.status(500).json({ message: "Internal Server Error" });
    }

}


module.exports = { searchController };
