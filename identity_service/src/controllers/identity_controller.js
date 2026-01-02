const logger = require("../utils/logger");
const { validateReg, validateLogin } = require("../utils/validation");
const User = require("../models/User_model");
const RefreshToken=require("../models/refreshToken");
const generateToken = require("../utils/generateToken");

const registerUser = async (req, res) => {
    logger.info("Registering new user");
    try {
        const { error } = validateReg(req.body);
        if (error) {
            logger.warn("Validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }
        const { username, email, password } = req.body;

        const user = await User.findOne({ $or: [{ email }, { username }] })
        if (user) {
            logger.warn("User already exists");
            return res.status(400).json({
                success: false,
                message: "User already exists"
            })
        }

        const newUser = new User({
            username,
            email,
            password
        })
        await newUser.save();
        logger.info("user registration completed", newUser._id);

        const { accessToken, refreshToken } = await generateToken(newUser);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            accessToken,
            refreshToken
        })

    } catch (e) {
        logger.error("User registration failed", e);
        res.status(500).json({
            success: false,
            message: "User registration failed"
        })
    }
}

//login user

const loginUser = async (req, res) => {
    logger.info("Login user");
    try {
        const { error } = validateLogin(req.body);
        if (error) {
            logger.warn("Validation error", error.details[0].message);
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            })
        }
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            logger.warn("User not found");
            return res.status(400).json({
                success: false,
                message: "User not found"
            })
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            logger.warn("Invalid credentials");
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            })
        }

        const { accessToken, refreshToken } = await generateToken(user);
        res.json({
            accessToken,
            refreshToken,
            userID: user._id
        })

    } catch (e) {
        logger.error("User login failed", e);
        res.status(500).json({
            success: false,
            message: "User login failed"
        })
    }
}

//refreshToken

const refreshTokenUser=async(req,res)=>{
    logger.info("Refresh token user");
    try {
        const {refreshToken}=req.body;
        if(!refreshToken){
            logger.warn("Refresh token not found");
            return res.status(400).json({
                success:false,
                message:"Refresh token not found"
            })
        }

        const storedToken=await RefreshToken.findOne({token:refreshToken});
        if(!storedToken ||storedToken.expiresAt<new Date()){
            logger.warn("Refresh token not found");
            return res.status(400).json({
                success:false,
                message:"Refresh token not found"
            })
        }

        const user=await User.findById(storedToken.user);
        if(!user){
            logger.warn("User not found");
            return res.status(400).json({
                success:false,
                message:"User not found"
            })
        }

        const {accessToken:newAccessToken,refreshToken:newRefreshToken}=await generateToken(user);

        await RefreshToken.deleteOne({_id:storedToken._id});

        res.json({
            accessToken:newAccessToken,
            refreshToken:newRefreshToken
        })





        
    } catch (e) {
       logger.error("Refresh token failed",e);
       res.status(500).json({
           success:false,
           message:"Refresh token failed"
       })
    }
}

//logout

const logoutUser=async(req,res)=>{
    logger.info("Logout user");
    try {
        const {refreshToken}=req.body;
        if(!refreshToken){
            logger.warn("Refresh token not found");
            return res.status(400).json({
                success:false,
                message:"Refresh token not found"
            })
        }

        const storedToken=await RefreshToken.findOne({token:refreshToken});
        if(!storedToken ||storedToken.expiresAt<new Date()){
            logger.warn("Refresh token not found");
            return res.status(400).json({
                success:false,
                message:"Refresh token not found"
            })
        }

        await RefreshToken.deleteOne({_id:storedToken._id});

        res.json({
            success:true,
            message:"User logged out successfully"
        })





    } catch (e) {
       logger.error("Logout failed",e);
       res.status(500).json({
           success:false,
           message:"Logout failed"
       })
    }
}

module.exports = { registerUser, loginUser,refreshTokenUser,logoutUser }