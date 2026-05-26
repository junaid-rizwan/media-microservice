require("dotenv").config();
const express = require("express");
const connectDB = require("./database/db");
const logger = require("./utils/logger");
const helmet = require("helmet");
const cors = require("cors");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const Redis = require("ioredis");
const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const userRoutes = require("./routes/identity-Routes");
const errorHandler = require("./middleware/errorHandler");


const app = express();
const PORT = process.env.PORT || 3001;

const redisClient = new Redis(process.env.REDIS_URL);
redisClient.on('error', (err) => logger.error("Redis client error", err));


app.use(helmet());
app.use(cors({
    origin:"*"
}));
app.use(express.json());
connectDB();
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.url}`);
    next();
})

const rateLimiter = new RateLimiterRedis({
    storeClient: redisClient,
    keyPrefix: "middleware",
    points: 10,
    duration: 1
})

app.use((req, res, next) => {
    rateLimiter.consume(req.ip).then(() => {
        next();
    }).catch(() => {
        logger.warn(`Rate limit exceeded for IP ${req.ip}`);
        return res.status(429).json({
            success: false,
            message: "Rate limit exceeded"
        })
    })
})

//ip base rate limiter for api

const apiRateLimiter = rateLimit({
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

app.use("/api/auth/register", apiRateLimiter);

app.use("/api/auth", userRoutes);

// Health check route
app.get('/api/auth/health', (req, res) => res.status(200).json({ status: 'OK' }));

app.use(errorHandler);




app.listen(PORT, '0.0.0.0', () => logger.info(`identity service running on port ${PORT}`));

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'Reason:', reason);
    process.exit(1);
})