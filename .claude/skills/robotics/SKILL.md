---
name: robotics
description: Use for robotics code: Arduino, ESP32, Raspberry Pi, ROS, motor control, sensors, PID, kinematics, serial communication and simulation.
---
# Robotics
- Read `resources/robotics/` for my boards, pinouts and wiring notes first.
- State hardware assumptions (board, sensors, voltage) before writing code.
- Separate hardware drivers from logic so it can be tested in simulation. Keep tests in `tests/`.
- Safety first: add limits, timeouts and an emergency stop to any motor code.
