/*
    This script is to handle robot data showing on screen.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/

/*
    TODO:
    Make sure to use the correct DOM element and pass correct variables
*/

//// Robot Status Variables ////
var float_data = 0.0
var int_data = 0
var string_data = "Manual"
var bool_data = false

/// DOM ///
var float_data_value = document.getElementById('float_data_value')
var int_data_value = document.getElementById('int_data_value')
var string_data_value = document.getElementById('string_data_value')
var bool_data_value = document.getElementById('bool_data_value')

var robot_status_interval = setInterval(robot_status_loop, 500)

function robot_status_loop(){

    /// Only update if webrtc data channel is created ///
    if (recv_data_webrtc){

        float_data_value.innerHTML = float_data.toFixed(2)
        int_data_value.innerHTML = int_data
        string_data_value.innerHTML = string_data
        bool_data_value.innerHTML = Boolean(bool_data)

    }
}