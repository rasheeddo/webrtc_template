/*
    This script is to nipple joystick and send joystick value
	to robot via WebRTC data channel.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/
///////////////////////
/// Nipple Jotstick ///
///////////////////////

var options = {
	zone: document.getElementById('nipple_joystick'),
	threshold: 0.1,
	position: { left: "50%", top: "50%"},
	mode: 'static',
	size: 350,
	color: '#228f77',
	dynamicPage: true,
}

const manager = nipplejs.create(options);

var thr_stick = 0;
var str_stick = 0;

function pubTwist(vx, wz){
	var json_data = {
		'cmd_vel': {
			'vx': vx,
			'wz': wz 
		}
	}
	sendJson(json_data)
}

manager.on('start', function (event, nipple) {
	console.log("Movement start");
});

manager.on('move', function (event, nipple) {
	thr_stick = Math.sin(nipple.angle.radian) * nipple.distance / options.size * 2;
	str_stick = Math.cos(nipple.angle.radian) * nipple.distance / options.size * 2;
});

manager.on('end', function () {
	thr_stick = 0.0
	str_stick = 0.0
	pubTwist(0.0, 0.0)

});

////////////////////
/// Teleop loop ///
///////////////////
var teleop_interval = setInterval(teleop_loop, 100)
var gamepad_thr;
var gamepad_str;
var from_pub_zero = false;
var gamepad_using = false
var joystick_using = false
function teleop_loop(){

	if ((thr_stick !== 0) || (str_stick !== 0)){
		let vx = thr_stick
		let wz = -str_stick 
		pubTwist(vx, wz)
		from_pub_zero = false
		joystick_using = true
		console.log(vx,wz)
	} 
	else if (from_pub_zero === false) {
		pubTwist(0, 0)
		from_pub_zero = true
		joystick_using = false
		console.log("stop joystick")
	}
}