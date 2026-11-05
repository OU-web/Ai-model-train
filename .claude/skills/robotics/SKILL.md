---
name: robotics
description: Use for robotics and embedded code with PlatformIO: Arduino, ESP32, Raspberry Pi, ROS, motors, sensors, PID, kinematics, serial communication, firmware build/upload and simulation.
---
# Robotics (PlatformIO)

## Before writing code, ask (one message)
Board, sensors/actuators, power/voltage, and what "working" looks like. State your assumptions back in 3 lines.

## Workflow
1. Create the project: `python scripts/new_project.py "<name>" --type robotics --board <board-id>` (e.g. esp32dev, uno).
2. Fill `hardware/pinout.md` with every pin used before writing drivers.
3. Structure: drivers (hardware access) in `lib/` or `src/drivers`, logic in separate files, `src/main.cpp` only wires things together.
4. Build: `pio run`. Static check: `pio check`. Logic tests: `pio test -e native` where a native env is configured.
5. Upload: `pio run -t upload` ONLY after I confirm the board is connected and the motors/actuators are safe (wheels lifted, power limited).
6. Read output: never run `pio device monitor` (it is interactive). Use `python scripts/serial_log.py <PORT> <BAUD> <SECONDS>` or ask me to paste the monitor output.
7. Update notes.md and hardware/pinout.md; suggest a git checkpoint.

## Safety rules (always)
- Every motor/actuator: speed and range limits, timeouts, and an emergency stop.
- Fail safe: on sensor timeout or error, stop actuators.
- First run of new motor code: low power, no load, I confirm before full power.
- Never invent pin numbers, voltages or library APIs. If unknown, ask or check the board docs and installed library.
- Pin library and platform versions in platformio.ini once a build succeeds.

## Read when needed
- references/platformio.md : commands, project layout, common problems on Windows
