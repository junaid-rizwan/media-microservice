const logger = require("../utils/logger");
const Post = require("../models/postModel");
const { json } = require("express");
const { publishEvent } = require("../utils/rabbitmq");

async function invalidatePostCache(req, input) {
    const keys = await req.redisClient.keys("post:*");
    if (keys.length > 0) {
        await req.redisClient.del(keys);
    }
}

const creatPost = async (req, res) => {
    try {
        const { content, mediaIds } = req.body;
        const newPost = new Post({
            user: req.user.userId,
            content,
            mediaIds: mediaIds || []
        })
        await newPost.save();
        await publishEvent("post.create", {
            postId:newPost._id.toString(),
            userId:req.user.userId,
            content:newPost.content,
            createdAt:newPost.createdAt
        })
        logger.info("Post created successfully", newPost);
        await invalidatePostCache(req, newPost._id.toString());
        res.status(201).json({ message: "Post created successfully", post: newPost })



    } catch (error) {
        logger.error("Error creating post:", error);
        res.status(500).json({ message: "Failed to create post" })
    }
}

const getAppPost = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const startIndex = (page - 1) * limit;

        const cacheKey = `post:${page}:${limit}`;

        const cachedPosts = await req.redisClient.get(cacheKey)
        if (cachedPosts) {
            return res.json(JSON.parse(cachedPosts));
        }

        const posts = await Post.find({}).sort({ createdAt: -1 }).skip(startIndex).limit(limit);
        const totalPosts = await Post.countDocuments();

        const result = {
            posts,
            totalPosts,
            currentPage: page,
            totalPages: Math.ceil(totalPosts / limit)
        }

        await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

        res.json(result);

    } catch (error) {
        logger.error("Error getting all posts :", error);
        res.status(500).json({ message: "Failed to get all posts" })
    }
}


const getPost = async (req, res) => {
    try {
        const postId = req.params.id;
        const cacheKey = `post:${postId}`;
        const cachedPost = await req.redisClient.get(cacheKey);
        if (cachedPost) {
            return res.json(JSON.parse(cachedPost));
        }

        const getPost = await Post.findById(postId);
        if (!getPost) {
            return res.status(404).json({ message: "Post not found" })
        }
        await req.redisClient.setex(cacheKey, 300, JSON.stringify(getPost));
        res.json(getPost);


    } catch (error) {
        logger.error("Error getting post:", error);
        res.status(500).json({ message: "Failed to get post" })
    }
}

const deletePost = async (req, res) => {
    try {
        const getId = req.params.id;
        const getpost=await Post.findOneAndDelete({
            _id:getId,
            user:req.user.userId
        })
        if (!getpost) {
            return res.status(404).json({ message: "Post not found" })
        }
        //publisher post deletion method
        await publishEvent('post.delete',{
            postId:getpost._id.toString(),
            userId:req.user.userId,
            mediaIds:getpost.mediaIds
        });

        
        await invalidatePostCache(req, getpost._id.toString());
        res.json({ getpost, message: "Post deleted successfully" })
    } catch (error) {
        logger.error("Error deleting post:", error);
        res.status(500).json({ message: "Failed to delete post" })
    }
}

module.exports = {
    creatPost,
    getAppPost,
    getPost,
    deletePost
}