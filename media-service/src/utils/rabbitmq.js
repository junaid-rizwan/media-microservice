const amqp=require("amqplib");
const logger=require("../utils/logger");

let connection=null;
let channel=null;

const EXCHANGE_NAME="social_media_events";

async function connectRabbitMq(){
    try{
        connection=await amqp.connect(process.env.RABBITMQ_URL);
        channel=await connection.createChannel();
        await channel.assertExchange(EXCHANGE_NAME,"topic",{durable:false});
        logger.info("Connected to RabbitMQ");
        return channel;

    }catch(err){
        logger.error("Failed to connect to RabbitMQ",err);
        process.exit(1);
    }
}

async function publishEvent(routingKey,message){
    if(!channel){
        await connectRabbitMq();
    }
    channel.publish(EXCHANGE_NAME,routingKey,Buffer.from(JSON.stringify(message)));
    logger.info("Event published to RabbitMQ",{routingKey});
}

async function consumeEvent(routingKey,callBack){
    if(!channel){
        await connectRabbitMq();
    }
    const q=await channel.assertQueue("",{exclusive:true});
    await channel.bindQueue(q.queue,EXCHANGE_NAME,routingKey);
    channel.consume(q.queue,(msg)=>{
        if(msg!==null){
            const content=JSON.parse(msg.content.toString());
            callBack(content);
            channel.ack(msg);
        }
    })
    logger.info("Event consumed from RabbitMQ",{routingKey});
}

module.exports={connectRabbitMq,publishEvent,consumeEvent};
