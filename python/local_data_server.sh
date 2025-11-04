#!/bin/bash

## This script is just to keep running local_data_server.py
## even when it got restarted.
## Created by Rasheed Kittinanthapanya.
## YouTube: https://www.youtube.com/@stepbystep-robotics

while true
do
    echo "Start local_data_server.py"
    python3 -u local_data_server.py
    echo "---- program crashed ----"
    sleep 1
done