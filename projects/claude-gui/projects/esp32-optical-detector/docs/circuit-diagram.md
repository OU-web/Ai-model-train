# ESP32 Optical Detector Circuit Diagram

## Components

1. ESP32 Development Board
2. TCS34725 RGB Color Sensor
3. BPW34 Photodiode (for visible light)
4. IR Photodiode (for infrared detection)
5. LM358 Operational Amplifier
6. SSD1306 OLED Display (128x64)
7. Resistors (10kΩ, 1kΩ, 220Ω)
8. Capacitors (0.1μF, 10μF)
9. Breadboard and Jumper Wires

## Circuit Connections

### Power Supply
- Connect 3.3V and GND from ESP32 to the breadboard power rails
- Connect 5V from ESP32 to the LM358 power input

### TCS34725 Connections
- VIN → 3.3V (Note: Use VIN instead of VCC)
- 3.3 → Not connected (Voltage regulator output)
- GND → GND
- SCL → GPIO22 (SCL)
- SDA → GPIO21 (SDA)
- INT → Not connected
- LED → 3.3V (for illumination)

### BPW34 Photodiode (Visible Light)
- Anode → GPIO34 (with 10kΩ pull-down resistor)
- Cathode → GND

### IR Photodiode
- Anode → GPIO35 (with 10kΩ pull-down resistor)
- Cathode → GND

### LM358 Operational Amplifier (8-pin DIP)
- Pin 1 (Output A): To ESP32 GPIO33 (Analog Input)
- Pin 2 (Inverting Input A): To Voltage Divider (Virtual Ground)
- Pin 3 (Non-inverting Input A): To IR Photodiode Anode
- Pin 4 (GND): To GND
- Pin 5 (Non-inverting Input B): Not Used
- Pin 6 (Inverting Input B): Not Used
- Pin 7 (Output B): Not Used
- Pin 8 (VCC): To 5V (or 3.3V)

### SSD1306 OLED Display
- VCC → 3.3V
- GND → GND
- SCL → GPIO22 (SCL)
- SDA → GPIO21 (SDA)

## Wiring Diagram

```plaintext
+---------------------+     +---------------------+
|      ESP32         |     |      TCS34725      |
+---------------------+     +---------------------+
| 3.3V               |-----| VCC                 |
| GND                |-----| GND                 |
| GPIO22 (SCL)        |-----| SCL                 |
| GPIO21 (SDA)        |-----| SDA                 |
| GPIO34             |-----| BPW34 Anode        |
| GPIO35             |-----| IR Photodiode Anode|
+---------------------+     +---------------------+

+---------------------+     +---------------------+
|      LM358         |     |      SSD1306       |
+---------------------+     +---------------------+
| V+                 |-----| VCC                 |
| V-                 |-----| GND                 |
| Out                |-----| (Amplified signal) |
+---------------------+     +---------------------+
```

## Notes
- The BPW34 photodiode is used for visible light detection
- The IR photodiode is used for infrared detection
- The LM358 amplifier can be used to amplify the IR photodiode signal if needed
- The TCS34725 provides RGB color information and can help distinguish between different light sources
- The SSD1306 display shows real-time readings from all sensors