/*
    This script is answer peer, it has to be running on web console side.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/
//////////////////////////
//// WebRTC variables ////
//////////////////////////
let peerConnection;
let localStream;
let remoteStream;
var data_channel;
var data_channel_answer;
var data_channel_type;
var offer;

var data_channel_open = false;
var recv_data_webrtc = false;

var created_answer = false;
var robot_video = document.getElementById("robot-video")

var last_recv_webrtc = new Date().getTime()

////////////////////////////////////////
//// WS for WebRTC Signaling server ////
////////////////////////////////////////
/*
    TODO
    Change the IP address to where the the web console is hosting.
    If test in same computer just leave as localhost.
    If hosting from robot computer, then put robot IP address.
    If hosting from AWS or VPS, then put a domain name here.
*/
const ws = new WebSocket("ws://localhost:6969/answer_client")     // ws
// const ws = new WebSocket("ws://192.168.8.100:6969/answer_client")     // ws


ws.addEventListener("open", () => {
        console.log("Connected to signaling server")
})
ws.addEventListener("message", ( message) => {
    // console.log("Got msg as " + message.data)
    offer = message.data;
    console.log(offer)

    /// once we received offer, we put a bit delay to create answer
    /// because new (better) offer might come later. 1 seconds is good enough
    if (created_answer === false){
        console.log("Create Answer")
        setTimeout(start_connect, 3000)
        created_answer = true
    }

})
ws.addEventListener("close", () => {
    console.log("close state")
    refresh_page();
})

////////////////////////////
///// WebRTC Functions /////
////////////////////////////
let servers = {
    iceServers: [

        /*
            TODO:
            if you want to use stun or turn server for a better connection
            you can put it here, or comment out all of it for local network.
        */

        // {
        //    urls: ['stun:stun1.l.google.com:19302', 
        //            'stun:stun2.l.google.com:19302']
        // }

        // {
        //     urls: [
        //             'stun:your-coturn-server.com:3478',
        //             'turn:your-coturn-server.com:3478', 
        //         ],
        // username: 'username-of-coturn-server',
        // credential: 'password-of-coturn-server'
        // }
    ]
}
let media_device_init = async () => {

    /*
        TODO:
        On web console side, if you want user to open camera or mic, 
        you will need to set video and audio flags here.
    */
    
    try {
        localStream = await navigator.mediaDevices.getUserMedia({video: false, audio: false})
        // localVideo_call.srcObject = localStream

        navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false } });
   
    } catch (error){
        console.log(error)
        refresh_page()
    }
}

let createPeerConnection = async () => {
    peerConnection = new RTCPeerConnection(servers)

    // this is just video player of remoteStream but no track yet.
    remoteStream = new MediaStream()
    robot_video.srcObject = remoteStream

    // once peer connection got track, just add peer track to remoteStream video player
    peerConnection.ontrack = async (event) => {
        event.streams[0].getTracks().forEach((track) => {
            remoteStream.addTrack(track)
        })
    }

    // create data channel
    peerConnection.ondatachannel = (event) => {
        //create data channel from what we got
        data_channel_answer = event.channel;
        data_channel_answer.onmessage = async (message) => {

            recv_data_webrtc = true

            /////////////////////////////
            /// Do somthing with data ///
            /////////////////////////////

            /// For test ///
            // console.log("New message from client " + message.data)
            // document.getElementById("chat-recv").value = message.data

            /// For ROS ///
            json_ros_data = JSON.parse(message.data);
            console.log(json_ros_data)

            /*
                TODO:
                this is where the web console receive data from robot via WebRTC data channel (from offer.js).
                
                We need to make sure to grab a correct JSON key and assign it to variables in this script.

            */

            float_data = json_ros_data.float_data
            int_data = json_ros_data.int_data
            string_data = json_ros_data.string_data
            bool_data = json_ros_data.bool_data

            last_recv_webrtc = new Date().getTime()

        }
        data_channel_answer.onopen = e => {
            console.log("Connection Opened!!");
            data_channel_open = true;
        }
        data_channel_answer.onclose = e => {
            console.log("========= CLOSE ========")
        }
    }
    data_channel_type = "answer"
    
    // every ICE candidate got updated, we also want it to update on textarea of offer-sdp
    // normally ICE candidate can be slower than createOffer, so we can add this later
    // by using peerConnection.localDescription
    peerConnection.onicecandidate = async (event) => {
        if(event.candidate){
            // document.getElementById(sdpType).value = JSON.stringify(peerConnection.localDescription)
            console.log("ice candidate " + JSON.stringify(peerConnection.localDescription))
            ws.send(JSON.stringify(peerConnection.localDescription))
        }
    }
}

let createAnswer = async () => {

    createPeerConnection()

    offer = JSON.parse(offer)
    await peerConnection.setRemoteDescription(offer)

    // answer of second peer should be localDescription of itself
    let answer = await peerConnection.createAnswer()
    await peerConnection.setLocalDescription(answer)

    console.log("created answer " + answer)
    ws.send(JSON.stringify(answer))

}

/// For ROS ///
function sendJson(json_data){

    let data = JSON.stringify(json_data);
    data += "\n";
    console.log(data);

    try{
        data_channel_answer.send(data);

    }
    catch(err){
        console.log(err.message);
    }

};

function refresh_page() {
    console.log("will be refresh in 2 seconds")
    setTimeout(function(){
        window.location.reload();
    }, 2000);
}

///////////////
//// Start ////
///////////////
/*
    TODO:
    If you need to start camera or mic from user device,
    uncomment the media_device_init().
    If only need to see robot camera, then leave it comment as is.
*/

// media_device_init()