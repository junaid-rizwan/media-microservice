require("dotenv").config();
const express=require("express");
const mongoose=require("mongoose");
const Redis=require("ioredis");
const cors=require("cors");
const helmet=require("helmet");
const logger=require("../src/utils/logger");
const PostRoutes=require("../src/routes/postRoutes");
const errorHandler=require("../src/middleware/errorHandler");
const { connectRabbitMq } = require("./utils/rabbitmq");

const app=express();
const PORT=process.env.PORT||3002;

mongoose.connect(process.env.MONGO_URI).then(()=>{
    logger.info("Connected to MongoDB")
}).catch((error)=>{
    logger.error("Failed to connect to MongoDB",error)
})

const redisClient=new Redis(process.env.REDIS_URL);

app.use(helmet());
app.use(cors());
app.use(express.json());

//ratelimiting

//routes->passredisclient to routes

app.use("/api/posts",(req,res,next)=>{
    req.redisClient=redisClient;
    next();
},PostRoutes)

// Health check route
app.get('/api/posts/health', (req, res) => res.status(200).json({ status: 'OK' }));

app.use(errorHandler);

async function startServer(){
    try{
        await connectRabbitMq();
        app.listen(PORT, '0.0.0.0', ()=>{
            logger.info(`Post service running on port ${PORT}`)
        })
    }catch(error){
        logger.error("Failed to start server",error)
        process.exit(1);
    }
}

startServer();



process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'Reason:', reason);
    process.exit(1);
})




