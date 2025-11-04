'''
	This script is one of Websocket client in robot side.
    It will receive UDP socket data from json_ros2_converter.py and
    send to websocket to server for data exchange.

    And it will send UDP socket data to json_ros2_converter.py when
    received data from websocket server.

    You don't need to change anything in this script.

    Deps: pip3 install websocket-client==1.4.2 rel

	Created by Rasheed Kittinanthapanya
	YouTube: https://www.youtube.com/@stepbystep-robotics

'''
import websocket as ws
import rel
import signal, sys
import json
import time
import threading
import socket
import pickle

SEND_PORT = 7777
RECV_PORT = 6666
IP = "127.0.0.1"
send_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

recv_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
recv_sock.bind(("0.0.0.0", RECV_PORT))
recv_sock.setblocking(0)

wsurl = "ws://localhost:8888/python_client"

start_once = True

def sigint_handler(signal, frame):
    print("Keyboard interrupt")
    sys.exit(0)

def on_message(wsapp, msg):
    print(msg)
    dump_packets = pickle.dumps(msg)
    send_sock.sendto(dump_packets,(IP, SEND_PORT))

def on_error(wsapp, error):
    global sender_thread
    sys.exit(0)
    print("ERROR", error)

def on_close(wsapp, close_status_code, close_msg):
    print("### closed ###")

def on_open(wsapp):
    global sender_thread, start_once
    print("Opened connection")
    if start_once:
        sender_thread.start()
        start_once = False

def sender_worker(wsapp):

    time.sleep(1)
    last_send_stamp = time.time()
    print("Start sender thread")
    while True:

        try:
            data, addr = recv_sock.recvfrom(60000)
            parse_data = pickle.loads(data)
        except socket.error:
            pass
        else:
            json_data = json.dumps(parse_data)
            try:
                ## send data to console at 10Hz is better
                ## to reduce browser load
                if (time.time() - last_send_stamp) > 0.1:
                    wsapp.send(json_data)
                    last_send_stamp = time.time()
            except Exception as e:
                print("Error in sender_worker")
                print(e)
                break
                sys.exit(0)

        time.sleep(0.01)

if __name__ == "__main__":

    global sender_thread

    signal.signal(signal.SIGINT, sigint_handler)

    wsapp = ws.WebSocketApp(wsurl, 
                            on_message=on_message,
                            on_open=on_open,
                            on_error=on_error,
                            on_close=on_close)

    sender_thread = threading.Thread(target=sender_worker, args=(wsapp,), daemon=True)
    wsapp.run_forever(dispatcher=rel, reconnect=1) 
    rel.signal(2, rel.abort)  # Keyboard Interrupt
    rel.dispatch()