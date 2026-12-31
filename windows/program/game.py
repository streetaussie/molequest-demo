"""
Mole-Quest: the RFID molecule card game.

Normal way to start:  double-click START_GAME.bat in the MoleQuest folder.
Or in a command window:   python program/game.py
    --demo       play without the reader (use the on-screen demo cards)
    --single     use slower one-by-one reading if cards are missed
    --nobrowser  do not open the browser by itself
Stop the game with Ctrl+C in the black window.
Settings (reader power etc.) are in settings.txt. You do not need to edit this file.
"""
import json
import os
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import common

try:
    import reader
except ImportError:          # pyserial is not installed
    reader = None

ARGS = set(sys.argv[1:])
lock = threading.Lock()
CARDS = {}        # tag ID -> element symbol
DEMO_CARDS = {}   # virtual tag ID -> element symbol when no cards are registered
ELEMENTS = {}     # symbol -> element data
ELEMENTS_RAW = "{}"
last_seen = {}    # tag ID -> time it was last read
sim = []          # demo tag IDs added with the on-screen buttons
reader_ok = False
POWER_DBM = 12.0
READER_PORT = ""
HOLD = 2.5        # seconds a card stays "on the board" after its last read
SINGLE = False


def connect():
    port = reader.find_port(READER_PORT)
    if not port:
        return None
    try:
        ser = reader.open_reader(port, POWER_DBM)
        print("Reader ready on", port, "(power %g dBm)" % POWER_DBM)
        return ser
    except (reader.serial.SerialException, OSError) as e:
        print("Cannot open the reader:", e)
        return None


def reader_loop():
    global reader_ok
    unknown = set()
    while True:
        ser = connect()
        if ser is None:
            reader_ok = False
            time.sleep(2)
            continue
        reader_ok = True
        try:
            while True:
                found = reader.poll_once(ser) if SINGLE else reader.poll_many(ser)
                now = time.time()
                with lock:
                    for epc in found:
                        last_seen[epc] = now
                        if epc not in CARDS and epc not in unknown:
                            unknown.add(epc)
                            print("Unregistered card seen (use REGISTER_CARDS.bat). Its ID is:", epc)
        except (reader.serial.SerialException, OSError):
            print("Lost contact with the reader. Reconnecting...")
            reader_ok = False
            try:
                ser.close()
            except Exception:
                pass
            time.sleep(2)


def board():
    now = time.time()
    with lock:
        catalog = CARDS or DEMO_CARDS
        ids = {e for e, t in last_seen.items() if now - t <= HOLD and e in CARDS}
        ids.update(sim)
        return [{"id": tag, "element": catalog[tag]} for tag in sorted(ids) if tag in catalog]


def card_catalog():
    """Return registered cards or virtual cards for the offline demo."""
    catalog = CARDS or DEMO_CARDS
    return [{"id": tag, "element": element} for tag, element in sorted(catalog.items())]


def read_file(name):
    with open(os.path.join(common.PROGRAM, name), "rb") as f:
        return f.read()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, body, ctype, code=200):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlparse(self.path)
        p = url.path
        if p == "/board":
            data = json.dumps({"board": board(), "reader": reader_ok})
            self.send(data.encode(), "application/json")
        elif p == "/cards":
            self.send(json.dumps({"cards": card_catalog(), "demo": not bool(CARDS)}).encode(), "application/json")
        elif p == "/sim":
            q = parse_qs(url.query)
            with lock:
                catalog = CARDS or DEMO_CARDS
                if "add" in q and len(sim) < 60:
                    requested = q["add"][0]
                    tag = requested if requested in catalog else next(
                        (tag for tag, element in sorted(catalog.items())
                         if element == requested and tag not in sim), None)
                    if tag and tag not in sim:
                        sim.append(tag)
                elif "undo" in q and sim:
                    sim.pop()
                elif "clear" in q:
                    sim.clear()
            self.send(b"{}", "application/json")
        elif p == "/elements.js":
            self.send(("const ELEMENTS_DATA=" + ELEMENTS_RAW + ";").encode("utf-8"), "application/javascript; charset=utf-8")
        elif p == "/molecules.js":
            self.send(read_file("molecules.js"), "application/javascript; charset=utf-8")
        elif p in ("/", "/index.html"):
            self.send(read_file("page.html"), "text/html; charset=utf-8")
        elif p == "/favicon.ico":
            self.send(b"", "image/x-icon", 204)
        else:
            self.send(b"", "text/plain", 404)


def start_up():
    """Load settings, elements and cards. Returns False if the game cannot start."""
    global CARDS, DEMO_CARDS, ELEMENTS, ELEMENTS_RAW, POWER_DBM, HOLD, SINGLE, READER_PORT
    settings, warns = common.load_settings()
    try:
        ELEMENTS, _, ELEMENTS_RAW = common.load_elements()
        CARDS, problems = common.load_cards(ELEMENTS)
    except common.SetupError as e:
        print("\nPROBLEM:", e)
        return False
    if not CARDS:
        counts = {"H": 8, "C": 4, "O": 6, "N": 2, "P": 4, "S": 5, "Cl": 6, "F": 5, "B": 5, "Si": 5, "Br": 5, "I": 5}
        DEMO_CARDS = {}
        n = 1
        for symbol, count in counts.items():
            if symbol in ELEMENTS:
                for _ in range(count):
                    DEMO_CARDS["DEMO%04d" % n] = symbol
                    n += 1
    POWER_DBM = settings["POWER_DBM"]
    READER_PORT = settings["READER_PORT"]
    SINGLE = "--single" in ARGS or settings["READ_MODE"] == "single"
    HOLD = settings["HOLD_SECONDS"]
    if SINGLE:
        HOLD = max(HOLD, 5.0)
    print("Mole-Quest")
    print("  Cards  :", len(CARDS), "registered (" + common.counts_text(CARDS, ELEMENTS) + ")")
    print("  Reader : power %g dBm, %s reading (change in settings.txt)" % (POWER_DBM, "one-by-one" if SINGLE else "fast"))
    for w in warns + problems:
        print("  Note   :", w)
    if POWER_DBM > 20:
        print("  Note   : power above 20 dBm makes the reader hot and lets it read from far away.")
    if not CARDS:
        print("  No cards registered yet. Use REGISTER_CARDS.bat. Starting in demo mode.")
        ARGS.add("--demo")
    return True


def main():
    if not start_up():
        return
    if "--demo" not in ARGS and reader is not None:
        threading.Thread(target=reader_loop, daemon=True).start()
    elif reader is None and "--demo" not in ARGS:
        print("pyserial is not installed (run: pip install pyserial). Starting in demo mode.")

    server = None
    for port in range(8765, 8771):
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
            break
        except OSError:
            continue
    if server is None:
        print("Could not start the game window (ports are busy). Close other Mole-Quest windows and try again.")
        return
    url = "http://127.0.0.1:%d" % server.server_address[1]
    print("Mole-Quest is running at", url)
    print("Press Ctrl+C here to stop.")
    if "--nobrowser" not in ARGS:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nGame stopped.")


if __name__ == "__main__":
    main()
