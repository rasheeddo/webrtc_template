/*
    This script is offer peer, it has to be running on robot side.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/
////////////////////////
/// WebRTC variables ///
////////////////////////
let peerConnection;
var localStream;
let remoteStream;
var data_channel;
var data_channel_answer;
var data_channel_type;

var answer;
var got_answer = false;
var got_answer_timestamp;

data_channal_created = false

const localVideo = document.querySelector('#user-video');
let video_on = false;

var created_offer = false;

var ws;
var ws_local;
////////////////////////////////////////
//// WS for WebRTC Signaling server ////
////////////////////////////////////////
/*
    TODO:
    Change the websocket address to where the signaling server is running.
    If we are running in local system, it should be localhost.

    For example, when running signaling server from aws,
    HTTP
    ws://your-aws-server-domain-name.com:6969/offer_client

    HTTPS
    wss://your-aws-server-domain-name.com:9443/offer_client
*/

ws = new WebSocket("ws://localhost:6969/offer_client")     // ws

ws.addEventListener("open", () => {
    console.log("Connected to signaling server")
    media_device_init()
})
ws.addEventListener("message", ( message ) => {
    if (message.data.startsWith("restart_offer")){
        console.log(message.data)
        refresh_page_now();
    } else{
        answer = message.data;
        console.log("got answer")
        got_answer = true;
        got_answer_timestamp = new Date().getTime()
    }
})

ws.addEventListener("close", () => {
    console.log("close state")
    refresh_page();
})

///////////////////////////////////////
///// WS for local data server ///////
//////////////////////////////////////
/*
    TODO:
    If there is no data sending from robot (local_data_server.py and ws_python_client.py don't run),
    then comment out this ws_local block.

    If there is data channel receive or transmit with the robot and web console,
    this ws_local should be uncomment, and  local_data_server.py and  ws_python_client.py should be running.

    Don't need to change the address, because  it will be running on the same machine (robot computer).
*/

// ws_local = new WebSocket("ws://localhost:8888/js_client")

// ws_local.addEventListener("open", () => {
//     console.log("Connect with local server")
// })

// ws_local.addEventListener("message", ( message ) => {
//     // console.log("got msg from local server " + message.data)
//     if (data_channal_created){
//         data_channel.send(message.data);
//     }
// })

// ws_local.addEventListener('error', (err) => {
//     console.log(err)
//     ws_local.close()
//     refresh_page_now()
// })


/////////////////////////////////////////////
/// Get video and audio from robot camera ///
/////////////////////////////////////////////
let gotDevices = async () => {
    // window.deviceInfos = deviceInfos
    let deviceInfos = await navigator.mediaDevices.enumerateDevices()
    console.log("Available devices ", deviceInfos)
    for (const deviceInfo of deviceInfos){
        
        /*
            TODO
            If your video device has specific name,
            use the cmd line "v4l2-ctl --list-devices" in linux and see the name printing.
            For example:
                Fake Device (platform:v4l2loopback-000):
                    /dev/video40

                Integrated_Webcam_HD: Integrate (usb-0000:00:14.0-7):
                    /dev/video0
                    /dev/video1
                    /dev/video2
                    /dev/video3

        */
        if (deviceInfo.label === "Fake Device"){
            console.log(deviceInfo)
            let deviceId = deviceInfo.deviceId
            return deviceId
        }
    }
}

let media_device_init = async () => {

    // let device_id = await gotDevices(getDevices())
    let device_id = await gotDevices()

    try {
        var deviceId = device_id  // fake device of Skydriod C10

        const constraints = {
            /* 
                TODO:
                change the audio, video flag as you need,
                for example 
                - if you need any camera, but no audio => audio: false, video: true
                - if you need a specific camera, video: {deviceId: deviceId ? {exact: deviceId} : undefined}
                  with the label of "Fake Device"

            */
            audio: false,
            // video: true

            // audio: true,
            video: {deviceId: deviceId ? {exact: deviceId} : undefined}
            
        }

        /// If needs specific video device
        localStream = await navigator.mediaDevices.getUserMedia(constraints)

        navigator.mediaDevices.getUserMedia({ audio: { autoGainControl: false } });
        
    } catch (error) {
        console.log(error)
        refresh_page()
    }

    createOffer()
    
}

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

let creatPeerConnection = async () => {
    peerConnection = new RTCPeerConnection(servers)

    // this is just video player of remoteStream but no track yet.
    remoteStream = new MediaStream()
    localVideo.srcObject = remoteStream

    // add track from localStream to peerConnection object
    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream)
    })

    // once peer connection got track, just add peer track to remoteStream video player
    peerConnection.ontrack = async (event) => {
        event.streams[0].getTracks().forEach((track) => {
            remoteStream.addTrack(track)
        })
    }

    data_channel = peerConnection.createDataChannel("channel")
    data_channel.onmessage = async (message) => {
        console.log(message.data)

        /// Receive data from answer side, then we send to ws_local
        if (ws_local !== undefined){
            ws_local.send(message.data)
        }
        
    }
    data_channel.onopen = e => {
        console.log("Connection Opened")
        data_channal_created = true
    }
    data_channel.onclose = e => {
        console.log("Closed data channel")
        data_channal_created = false
        refresh_page()
    }

    data_channel_type = "offer"

    peerConnection.onicecandidate = async (event) => {
        if(event.candidate){
            console.log("update ice candidate")
            try {
                ws.send(JSON.stringify(peerConnection.localDescription))
                // console.log("offer ICE", JSON.stringify(peerConnection.localDescription))
            } catch (error){
                console.log(error)
                refresh_page_now()
            }
            
        }
    }
}

let createOffer = async () => {
    
    creatPeerConnection()

    // create offer
    let offer = await peerConnection.createOffer()
    await peerConnection.setLocalDescription(offer)

    console.log("offer SDP" + JSON.stringify(offer))

    try {
        ws.send(JSON.stringify(offer))
    } catch (error) {
        console.log(error)

        refresh_page_now()
    }
    created_offer = true;
}

let addAnswer = async () => {

    answer = JSON.parse(answer)
    try {
        peerConnection.setRemoteDescription(answer)
    } catch (error) {
        console.log(error)
    }
    video_on = true;
}


function refresh_page() {

    if (ws_local !== undefined){
        ws_local.close()
    }
    
    ws.close()
    console.log("will be refresh in 2 seconds")
    setTimeout(function(){
        
       window.location.reload();
    }, 2000);
}

function refresh_page_now(){

    if (ws_local !== undefined){
        ws_local.close()
    }

    ws.close()
    setTimeout(function(){
        
        window.location.reload();
    }, 100);
}