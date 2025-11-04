/*
    This script is a helper of offer script and 
    keep sending heartbeat to signaling server,
    at least we could know the robot is alive or not.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/

///////////////////////////////////////
/// Checking video and unmuted loop ///
/// This code block only need when  
/// want to display user video on
/// robot screen
///////////////////////////////////////
// var checking_video_interval = setInterval(checking_video_callback, 1000);
// let prev_video_time = localVideo.currentTime
// let put_logo = true;

// function checking_video_callback(){
//     //checking the video is playing by looking on a timestamp
//     //console.log(localVideo.currentTime);
//     // if ((localVideo.currentTime == prev_video_time) && video_on){
//     //     if (put_logo){
//     //         localVideo.src = "";
//     //         localVideo.pause();
//     //         put_logo = false;
//     //         console.log("put logo")
//     //     } 
//     //     console.log("try reconnnecting")
//     // } else {
//     //     put_logo = true;
//     // }
//     // prev_video_time = localVideo.currentTime;
//     // //console.log("mute " + localVideo.muted)
//     // if (localVideo.muted && video_on){
//     //     localVideo.muted = false;
//     //     console.log("try unmuted");
//     //     localVideo.play();
//     // }
// }

///////////////////////
/// Add answer loop ///
///////////////////////
var start_timestamp = new Date().getTime()
var time_since_start;
var added_answer = false;
var add_answer_interval = setInterval(add_answer_callback, 1000);

function add_answer_callback(){

    // we gonna addAnswer after some period of time
    // because we want to make sure we got the last ice candidate
    // last ice candidate is required for different network connection
    if (got_answer){
        var got_answer_period = new Date().getTime() - got_answer_timestamp;
        console.log("got answer period " + got_answer_period)
        if (got_answer_period > 500){ //1000
            console.log("add Answer=>>>>>>")
            addAnswer()
            got_answer = false;
            added_answer = true;
        }
    } 
}

////////////////////////////////////////
/// Pinging to server once connected ///
////////////////////////////////////////
var ping_interval = setInterval(ping_callback, 1000);

function ping_callback(){

    if (created_offer === true) {
        let ping_stamp = new Date().getTime()
        let offer_ping_obj = {
            'ping': "offer_ping",
            'stamp': ping_stamp
        }
        ws.send(JSON.stringify(offer_ping_obj))

    }
}