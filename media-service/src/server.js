require("dotenv").config();
const express=require('express');
const mongoose=require("mongoose");
const logger=require("../src/utils/logger");
const cors=require("cors");
const helmet=require("helmet");
const mediaRoutes=require("../src/routes/mediaRoutes");
const { connectRabbitMq,consumeEvent } = require("./utils/rabbitmq");
const {handlePostDelete}=require("../src/eventhandlers/mediaEventHandler");


const app=express();
const PORT=process.env.PORT||3003;

mongoose.connect(process.env.MONGO_URI).then(()=>{
    logger.info("Connected to MongoDB");
}).catch((error) => {
    logger.error("Failed to connect to MongoDB", error);
});

app.use(cors());
app.use(helmet());
app.use(express.json());


app.use("/api/media",mediaRoutes);

// Health check route
app.get('/api/media/health', (req, res) => res.status(200).json({ status: 'OK' }));

async function startServer() {
    try{
        await connectRabbitMq();

        //consumeEvent

        await consumeEvent("post.delete",handlePostDelete)


        app.listen(PORT, '0.0.0.0', ()=>{
            logger.info(`Server is running on port ${PORT}`);
        })

    }catch(err){
        logger.error("Failed to start server",err);
        process.exit(1);
    }
    
}

startServer();


process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'Reason:', reason);
    process.exit(1);
})
