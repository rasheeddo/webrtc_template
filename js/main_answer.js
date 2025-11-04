/*
    This script is a helper of answer script and 
    keep sending heartbeat to robot side once connected.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/
///////////////////////
//// Auto connect ////
//////////////////////
function start_connect(){
    console.log("start auto connect")
    createAnswer();
}



setTimeout(askToRefreshIfNotConnected, 15000)
recv_data_webrtc = false;
function askToRefreshIfNotConnected() {

    if (data_channel_open !== true && recv_data_webrtc !== true){
        alert("It's taking too long for connection..\n Please press OK to refresh")
        window.close()
    }
    
}

///////////////////////
//// Hearbeat loop ////
//////////////////////
function heartbeat_callback() {

    var json_heartbeat = {
        'timestamp' : 0
    }
    if (data_channel_open === true){
        json_heartbeat.timestamp = new Date().getTime()
        sendJson(json_heartbeat)
    }
}

var heartbeat_interval = setInterval(heartbeat_callback, 1000);
