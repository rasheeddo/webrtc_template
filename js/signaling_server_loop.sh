#!/bin/bash

## This script is just to keep running signaling server
## even when it got restarted.
## Created by Rasheed Kittinanthapanya.
## YouTube: https://www.youtube.com/@stepbystep-robotics

while true
do
    echo "Start signaling_server.js"
    node signaling_server.js
    echo "---- program crashed ----"
    sleep 1
done