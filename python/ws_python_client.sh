#!/bin/bash

## This script is just to keep running ws_python_client.py
## even when it got restarted.
## Created by Rasheed Kittinanthapanya.
## YouTube: https://www.youtube.com/@stepbystep-robotics

while true
do
    echo "Start ws_python_client.py"
    python3 -u ws_python_client.py
    echo "---- program crashed ----"
    sleep 1
done