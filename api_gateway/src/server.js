require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Redis = require("ioredis");
const helmet = require("helmet");
const { RedisStore } = require("rate-limit-redis");
const { rateLimit } = require("express-rate-limit");
const logger = require("../src/utils/logger");
const errorHandler = require("../src/middleware/errorHandler");
const proxy = require("express-http-proxy");
const { validateToken } = require("./middleware/authMiddleware");


const app = express();
const PORT = process.env.PORT || 3000;

const redisClient = new Redis(process.env.REDIS_URL);

app.use(helmet());
app.use(cors({
    origin: "*"
}));
app.use(express.json());

//reatelimiting

const RateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger.warn(`Rate limit exceeded for IP ${req.ip}`);
        return res.status(429).json({
            success: false,
            message: "Rate limit exceeded"
        })
    },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.call(...args)
    })
})

app.use(RateLimiter);

app.use((req, res, next) => {
    logger.info(`${req.method} ${req.url}`);
    next();
})



//creating proxy

const proxyOptions = {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace(/^\/v1/,"/api")
    },
    proxyErrorHandler:(err,res,next)=>{
        logger.error(`proxy error ${err.message}`);
        res.status(500).json({
            success:false,
            message:"Something went wrong"
        })
    }
}

//setting up proxy for identiyu service
app.use("/v1/auth",proxy(process.env.IDENTITY_SERVICE_URL,{
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
        proxyReqOpts.headers['content-type']="application/json";
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`proxy response ${proxyResData}`);
        return proxyResData;
    }
}));

//setting proxy for post service

app.use('/v1/posts',validateToken,proxy(process.env.POST_SERVICE_URL,{
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
        proxyReqOpts.headers['content-type']="application/json";
        proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`proxy response ${proxyResData}`);
        return proxyResData;
    }


}))

//setting proxy for media service

app.use('/v1/media',validateToken,proxy(process.env.MEDIA_SERVICE_URL,{
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
        proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
        if(!srcReq.headers['content-type'].startsWith('multipart/form-data')){
            proxyReqOpts.headers['content-type']="application/json";
        }
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`proxy response ${proxyResData}`);
        return proxyResData;
    },
    parseReqBody:false,

}))

//setting proxy for search service

app.use('/v1/search',validateToken,proxy(process.env.SEARCH_SERVICE_URL,{
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts,srcReq)=>{
        proxyReqOpts.headers['x-user-id']=srcReq.user.userId;
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`proxy response ${proxyResData}`);
        return proxyResData;
    }
}))



app.use(errorHandler);

app.listen(PORT,()=>logger.info(`api gateway running on port ${PORT}`));
app.listen(PORT,()=>logger.info(`Identity service running on port ${process.env.IDENTITY_SERVICE_URL}`));
app.listen(PORT,()=>logger.info(`post service running on port ${process.env.POST_SERVICE_URL}`));
app.listen(PORT,()=>logger.info(`media service running on port ${process.env.MEDIA_SERVICE_URL}`));
app.listen(PORT,()=>logger.info(`search service running on port ${process.env.SEARCH_SERVICE_URL}`));