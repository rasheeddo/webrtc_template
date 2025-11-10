'''
	This script is to subscribe ROS topics in robot and 
	send it via UDP socket to ws_python_client (to web console).
	Then receive UDP socket from ws_python_client (from web console) 
	and publish it as ROS topics in robot.

	Created by Rasheed Kittinanthapanya
	YouTube: https://www.youtube.com/@stepbystep-robotics

'''
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Float32, Int16, Bool, Int16MultiArray
from geometry_msgs.msg import Twist
import socket
import pickle
import time
import json

### UDP socket setup for local data transfer ###
SEND_PORT = 6666
RECV_PORT = 7777
IP = "127.0.0.1"
send_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

'''
TODO
	This "send_packets" is the json data that we will send to web console.
	This should be the sensor data, robot status or etc.

	Change the key and initial value of "send_packets" according to what your web console is sending.
	Try checking on js/answer.js at the function createPeerConnection() inside event peerConnection.ondatachannel().
'''
send_packets = {
	"float_data": 0.0,
	"int_data": 0,
	"string_data": "Manual",
	"bool_data": False
}

recv_sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
recv_sock.bind(("0.0.0.0", RECV_PORT))
recv_sock.setblocking(0)

class JsonRos2Converter(Node):

	def __init__(self):

		super().__init__("json_ros2_converter_node")

		### ROS2 local variables ###
		self.console_timestamp = time.time()
		self.last_send_packets_stamp = time.time()
	
		### Pub/Sub ###
		'''
		TODO
			Change ROS topic name, type according to what you want to publish to ROS env.
			This is what you will receive from web console, you can put it to ROS topic.
		'''
		self.number_pub = self.create_publisher(Float32, "/web/number", 10)
		self.pwm_cmd_pub = self.create_publisher(Int16, "/web/pwm_cmd", 10)
		self.servo_cmd_pub = self.create_publisher(Int16MultiArray, "/zmoab/servo_cmd", 10)
		self.button_state_pub = self.create_publisher(Bool, "/web/button", 10)
		self.cmd_vel_pub = self.create_publisher(Twist, "/cmd_vel", 10)

		'''
		TODO
			Change ROS topic of what your robot/sensor status publishing.
			We will subscribe and send it to web console to display of screen.
		'''
		self.float_sub = self.create_subscription(Float32, "/robot/float_data", self.float_data_callback, 10)
		self.int_sub = self.create_subscription(Int16, "/robot/int_data", self.int_data_callback, 10)
		self.string_sub = self.create_subscription(String, "/robot/string_data", self.string_data_callback, 10)
		self.bool_sub = self.create_subscription(Bool, "/robot/bool_data", self.bool_data_callback, 10)

		### Loop ###
		print("Start json_ros2_converter")
		self.timer = self.create_timer(0.01, self.timer_callback)

	#####################
	### Ros callbacks ###
	#####################
	def float_data_callback(self, msg):
		send_packets['float_data'] = msg.data

	def int_data_callback(self, msg):
		send_packets['int_data'] = msg.data

	def string_data_callback(self, msg):
		send_packets['string_data'] = msg.data

	def bool_data_callback(self, msg):
		send_packets['bool_data'] = msg.data


	############
	### Loop ###
	############
	def timer_callback(self):

		try:
			data, addr = recv_sock.recvfrom(1024)
			parse_data = pickle.loads(data)
		except socket.error:
			pass
		else:
			parse_data = json.loads(parse_data)

			'''
			TODO
				Each if the parse_data's key is the json data that we receive from web console input command.
				We need to make sure to read the key correctly.

				Change the key here to match what web console is sending.

				timestamp key is like a heart-beat checking message, to let you know that the connection is established.
				No need to change timestamp key.

				Key that we are focusing on is "input_number", "pwm_cmd", "button_state" and "cmd_vel".
				Try checking on js/control_input.js 
			'''
			if not (parse_data.get('timestamp') is None):
				# self.console_timestamp = parse_data['timestamp']/1000
				self.console_timestamp = time.time()
				print("console_timestamp", self.console_timestamp)

			elif not (parse_data.get('input_number') is None):
				print(parse_data)
				number_msg = Float32()
				number_msg.data = float(parse_data['input_number'])
				self.number_pub.publish(number_msg)

			elif not (parse_data.get('pwm_cmd') is None):
				print(parse_data)
				pwm_cmd_msg = Int16()
				pwm_cmd_msg.data = int(parse_data['pwm_cmd'])
				self.pwm_cmd_pub.publish(pwm_cmd_msg)

				servo_cmd_msg = Int16MultiArray()
				servo_cmd_msg.data = [int(parse_data['pwm_cmd']), 1500]
				self.servo_cmd_pub.publish(servo_cmd_msg)

			elif not (parse_data.get('button_state') is None):
				print(parse_data)
				button_msg = Bool()
				button_msg.data = bool(parse_data['button_state'])
				self.button_state_pub.publish(button_msg)

			elif not (parse_data.get('cmd_vel') is None):
				print(parse_data)
				cmd_vel_msg = Twist()
				cmd_vel_msg.linear.x = float(parse_data['cmd_vel']['vx'])
				cmd_vel_msg.angular.z = float(parse_data['cmd_vel']['wz'])
				self.cmd_vel_pub.publish(cmd_vel_msg)

		### Continuously send what we receive from ROS, sensor data, robot status
		### to the web console via UDP socket
		### not to overload the network, just every 0.1 seconds (10Hz)
		if (time.time() - self.last_send_packets_stamp) > 0.1:
			dump_packets = pickle.dumps(send_packets)
			send_sock.sendto(dump_packets,(IP, SEND_PORT))
			self.last_send_packets_stamp = time.time()

		

def main(args=None):
	rclpy.init(args=args)
	node = JsonRos2Converter()
	rclpy.spin(node)
	node.destroy()
	rclpy.shutdown()

if __name__ == '__main__':
	main()