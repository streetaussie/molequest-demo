"""
Talking to the YRM100 reader. Used by both game.py and register_cards.py,
so the reader power is set in one place only (settings.txt).
You do not need to edit this file.
"""
import time

import serial
import serial.tools.list_ports

BAUD = 115200


def frame(cmd, params=b""):
    body = bytes([0x00, cmd]) + len(params).to_bytes(2, "big") + params
    return b"\xBB" + body + bytes([sum(body) & 0xFF]) + b"\x7E"


POLL = frame(0x22)                                   # read one tag
MULTI = frame(0x27, bytes([0x22, 0x00, 0x1E]))       # read many tags (30 rounds)


def power_frame(dbm):
    return frame(0xB6, round(dbm * 100).to_bytes(2, "big"))


def tags_in(data):
    """Return the tag IDs (EPC) found inside the reader's reply."""
    found = []
    i = 0
    while True:
        i = data.find(b"\xBB\x02\x22", i)
        if i == -1 or len(data) < i + 5:
            break
        length = (data[i + 3] << 8) | data[i + 4]
        end = i + 5 + length
        if len(data) < end + 2:
            break
        found.append(data[i + 8:end - 2].hex().upper())
        i = end + 2
    return found


def find_port(preferred=""):
    if preferred:
        return preferred
    for p in serial.tools.list_ports.comports():
        description = (p.description or "").upper()
        if "CH340" in description or "CH341" in description or "USBSERIAL" in p.device.upper() or (p.vid == 0x1A86 and p.pid in (0x7523, 0x5523)):
            return p.device
    return None


def open_reader(port, power_dbm):
    """Open the port and set the power. Raises serial.SerialException / OSError on failure."""
    ser = serial.Serial(port, BAUD, timeout=0.3)
    time.sleep(0.3)
    ser.reset_input_buffer()
    ser.write(power_frame(power_dbm))
    time.sleep(0.3)
    ser.read(ser.in_waiting)
    return ser


def poll_once(ser, wait=0.15):
    ser.reset_input_buffer()
    ser.write(POLL)
    time.sleep(wait)
    return tags_in(ser.read(ser.in_waiting))


def poll_many(ser):
    ser.reset_input_buffer()
    ser.write(MULTI)
    buf = b""
    stop = time.time() + 1.0
    while time.time() < stop:
        time.sleep(0.05)
        buf += ser.read(ser.in_waiting)
        if b"\xBB\x01\x27" in buf or b"\xBB\x01\xFF" in buf:
            break
    return tags_in(buf)
