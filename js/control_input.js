/*
    This script is to handle control input and send data
    from web console back to robot via WebRTC data channel.

    Created by Rasheed Kittinanthapanya.
    YouTube: https://www.youtube.com/@stepbystep-robotics

*/

/*
    TODO:
    Make sure to use the correct DOM element and pass correct variables
*/

////////////////////
/// Input number ///
////////////////////
var number_input = document.getElementById('number_input')
number_input.onchange = function(){
    console.log("input number: ", this.value)
    let value = parseFloat(this.value)
    var json_data = {
        'input_number': value
    }
    sendJson(json_data)
}

//////////////
/// Slider ///
/////////////
var slider_input = document.getElementById('slider_input')
var slider_value = document.getElementById('slider_value')

slider_input.oninput = function() {
    console.log("pwm slider: ", this.value)
    let value = parseInt(this.value)
    slider_value.innerHTML = this.value
    var json_data = {
        'pwm_cmd': value
    }
    sendJson(json_data)
}

//////////////
/// Button ///
//////////////
var button_state = false

function button_input_press(){
    button_state = ! button_state
    console.log("button state: ", button_state)
    var json_data = {
        'button_state': button_state
    }
    sendJson(json_data)
}