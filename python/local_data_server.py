'''
	This script is to serve as Websocket server in robot side.
    There will be two clients as
    1. ws_python_client.py
    2. offer.js  (ws_local)
    Data from/to each node will be exchanged here.

    You don't need to change anything in this script.

    Deps: pip3 install websockets==10.4

	Created by Rasheed Kittinanthapanya
	YouTube: https://www.youtube.com/@stepbystep-robotics

'''
import websockets
import asyncio
import sys

global ws_js, ws_python
ws_js = None
ws_python = None

WS_PORT = 8888

print("Server is running on port {}".format(WS_PORT))

async def echo(websocket, path):

    global ws_js, ws_python

    print("New client connected as {}".format(path))

    if (path == "/python_client"):
        ws_python = websocket
        print("here")
    elif (path == "/js_client"):
        ws_js = websocket

    try:
        async for message in websocket:

            if path == "/python_client":
                if ws_js != None:
                    await ws_js.send(message)
                # print(message)
            elif path == "/js_client":
                print("Got console_data")
                if (ws_python != None) and message.startswith("{"):
                    await ws_python.send(message)
            else:
                await websocket.send("send to unknown..")
    except websockets.exceptions.ConnectionClosed as e:
        print("Client disconnected")
        sys.exit(0)

start_server = websockets.serve(echo, "localhost", WS_PORT)
asyncio.get_event_loop().run_until_complete(start_server)
asyncio.get_event_loop().run_forever()