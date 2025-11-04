/*
    This script nodejs running on signaling server.
    
    TODO: Make sure to uncomment either of HTTPS block or just HTTP block

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/
////////////////////////
//// For https SSL /////
////////////////////////
// const fs = require('fs');
// const https = require('https');

// var privateKey  = fs.readFileSync('/home/ubuntu/privkey.pem', 'utf8'); ///home/ubuntu/privkey.pem
// var certificate = fs.readFileSync('/home/ubuntu/fullchain.pem', 'utf8'); ///home/ubuntu/fullchain.pem

// var credentials = {key: privateKey, cert: certificate};
// var express = require('express');
// var app = express();
// const httpsServer = https.createServer(credentials, app)
// httpsServer.listen(9443);
// console.log("Server is running...")
// var WebSocketServer = require('ws').Server;
// var wss = new WebSocketServer({
//     server: httpsServer 
// });

////////////////////////
//// For local HTTP ////
////////////////////////
const { server } = require('websocket')
const WebSocket = require('ws')
const wss = new WebSocket.Server( {port: 6969} )

////////////////////
//// Code Start ////
////////////////////
var offer;
var answer;
var ws_offer;
var ws_answer;
var got_offer = false;
var got_answer = false;
var start_timestamp = new Date().getTime()
var offer_ping_stamp = new Date().getTime()
var answer_come_first = false;
wss.on('connection', (ws,req) => {

    ws.uuid = req.url.replace('/?uuid=', '')
    console.log("New client connected as " + ws.uuid)

    if (ws.uuid === '/offer_client'){
        ws_offer = ws
        offer_ping_stamp = new Date().getTime()
    } 
    
    else if (ws.uuid === "/answer_client"){
        ws_answer = ws

        /// if answer_client comes and already offer_client here
        /// we send generated offer to answer_client immediately
        if (got_offer === true){
            // for (var i=0; i<5;i++){
            //     ws_answer.send(JSON.stringify(offer))
            //     console.log("send offer to /anwser_client")
            // }
            ws_answer.send(JSON.stringify(offer))
            console.log("send offer to /anwser_client")
            
        } 
        /// but if answer_client but offer_client not here yet
        /// we then wait for offer_client first
        else {
            answer_come_first = true;
            console.log("answer comes first")
        }
        
    }

    ws.on('message', message => {

        // console.log("got message " + message)
        // console.log("type is " + typeof(message))
        if (ws.uuid === "/offer_client"){

            let msg_data = JSON.parse(message)

            /// offer_client will always send ping to signaling_server
            /// to ensure offer_client still alive
            if (msg_data.hasOwnProperty("ping")){
                offer_ping_stamp = new Date().getTime()
                console.log("got offer_ping " + msg_data.stamp)
            } 
            /// if message is not ping then it's offer message, we store it
            else {
                console.log("got offer")
                offer = JSON.parse(message)
                got_offer = true;
            }

            /// in case answer_client already joined,
            /// we need to send offer to answer_client right now
            if (answer_come_first === true){
                // for (var i=0; i<5;i++){
                //     ws_answer.send(JSON.stringify(offer))
                //     console.log("send offer to /anwser_client")
                // }
                ws_answer.send(JSON.stringify(offer))
                console.log("send offer to /anwser_client")
                
            }

            start_timestamp = new Date().getTime()

        } else if (ws.uuid === "/answer_client"){

            /// answer_client will send message when it receives offer only
            /// if signaling_server got offer then send answer back to offer_client now
            console.log("got answer")
            answer = JSON.parse(message)
            got_answer = true;
            
            if (got_offer === true){
                ws_offer.send(JSON.stringify(answer))
                console.log("send answer to /offer_client")
            }

            /// put this flag back to false to prevent
            /// send offer to answer_client many times
            answer_come_first = false;
            
            start_timestamp = new Date().getTime()
        }
    })

    ws.on('close', () => {

        console.log(`client ${ws.uuid} got disconnected`)

        if (ws.uuid === "/offer_client"){
            ws.close()
            ws_offer = null
            got_offer = false
        } else if (ws.uuid === "/answer_client"){
            
            ws_answer = null
            got_answer = false
            answer_come_first = false;
            start_timestamp = new Date().getTime()
            // when answer closed, we send some text to offer
            // to let it refresh its page automatically
            ws.close()
            if (ws_offer !== null){
                let restart_msg = "restart_offer"
                ws_offer.send(restart_msg)
            }
        }
    })
})

var loop_interval = setInterval(loop_callback, 500);

function loop_callback(){

    let time_passed = new Date().getTime() - start_timestamp

    let offer_alone_time_passed = new Date().getTime() - offer_ping_stamp

    /// if offer still staying but offer_alone_time_passed more than 10 sec, then it seems like
    /// robot is unplugged the battery, so we need to clear out everything
    if ((got_offer === true) && (got_answer === false) && (offer_alone_time_passed > 10000)){
        // offer page got closed by unplug the battery
        console.log("Only offer too long, clear all ws")
        ws_offer.close()
        ws_offer = null
        got_offer = false
        ws_answer = null
        got_answer = false
        answer_come_first = false;
    }
}