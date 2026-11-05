#!/usr/bin/env python3
"""Capture serial output for N seconds, then exit (safe for Claude Code; no interactive monitor).
Usage: python scripts/serial_log.py COM5 115200 10
Requires: pip install pyserial
"""
import sys, time
import serial

port = sys.argv[1]
baud = int(sys.argv[2]) if len(sys.argv) > 2 else 115200
seconds = float(sys.argv[3]) if len(sys.argv) > 3 else 10
end = time.time() + seconds
with serial.Serial(port, baud, timeout=0.5) as s:
    while time.time() < end:
        line = s.readline()
        if line:
            print(line.decode(errors="replace").rstrip())
