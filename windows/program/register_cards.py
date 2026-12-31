"""
Mole-Quest card registration.
Teaches the computer which RFID card is which element.
Start it with REGISTER_CARDS.bat (or: python program/register_cards.py).
The result is saved in cards.json (in the MoleQuest folder).
Reader power comes from settings.txt, the same as the game. You do not need to edit this file.
"""
import time

import common

NEW_STRIP_PLAN = (("H", 8), ("C", 4), ("N", 2), ("O", 6), ("P", 4), ("S", 5), ("F", 5), ("Cl", 6), ("B", 5), ("Si", 5), ("Br", 5), ("I", 5))

try:
    import reader
except ImportError:
    reader = None


def connect(power, preferred=""):
    """Open the reader and set its power. Keeps trying until it works."""
    while True:
        port = reader.find_port(preferred)
        if not port:
            print("Reader not found. Plug it into a USB port on the laptop.")
            input("Press Enter to look again...")
            continue
        try:
            ser = reader.open_reader(port, power)
            print("Reader ready on %s (power %g dBm)" % (port, power))
            return ser
        except (reader.serial.SerialException, OSError) as e:
            print("Cannot open the reader yet:", e)
            input("Unplug the reader, plug it back in, wait 3 seconds, then press Enter...")


def scan(ser, seconds=4):
    seen = {}
    stop = time.time() + seconds
    while time.time() < stop:
        for epc in reader.poll_once(ser, 0.2):
            seen[epc] = seen.get(epc, 0) + 1
    return seen


def main():
    settings, warns = common.load_settings()
    for w in warns:
        print("Note:", w)
    try:
        elements, _, _ = common.load_elements()
        cards, problems = common.load_cards(elements, keep_all=True)
    except common.SetupError as e:
        print("\nPROBLEM:", e)
        print("Nothing was changed.")
        return
    for p in problems:
        print("Note:", p)
    if reader is None:
        print("pyserial is not installed. Run:  pip install pyserial")
        return

    symbols = list(elements)
    names = {s: elements[s]["name"] for s in symbols}
    choices = ", ".join(symbols[:-1]) + " or " + symbols[-1] if len(symbols) > 1 else symbols[0]
    print("Loaded", len(cards), "saved cards from cards.json")

    remaining = {
        symbol: max(0, count - sum(1 for value in cards.values() if value == symbol))
        for symbol, count in NEW_STRIP_PLAN
    }
    planned = sum(remaining.values())
    print("Guided card order:", ", ".join("%s x%d" % item for item in NEW_STRIP_PLAN))
    print("Sort your labeled cards into this order, or choose M for manual assignment.")
    guided_answer = input("Automatically assign the next planned element as you scan? (Y/n; M=manual): ").strip().lower()
    guided = planned > 0 and guided_answer not in ("n", "no", "m", "manual")
    if not planned:
        print("The planned card counts are already complete; using manual assignment.")
    elif not guided:
        print("Manual assignment selected.")

    def ask_element():
        while True:
            s = input("Which element is this card? (%s): " % choices).strip().capitalize()
            if s in elements:
                return s
            print("Please type one of:", ", ".join(symbols))

    def show_counts():
        print("\nRegistered so far: %d cards  ->  %s" % (len(cards), common.counts_text(cards, elements)))

    ser = connect(settings["POWER_DBM"], settings["READER_PORT"])
    try:
        while True:
            show_counts()
            next_symbol = next((symbol for symbol, _ in NEW_STRIP_PLAN if remaining[symbol] > 0), None) if guided else None
            if guided and next_symbol:
                print("Next strip will be assigned:", names[next_symbol], "(%s)." % next_symbol)
                print("Remaining in guided plan for this element:", remaining[next_symbol])
            elif guided:
                print("All planned cards are assigned. Switching to manual assignment.")
                guided = False
            ans = input("\nPut ONE card on the reader, then press Enter (only type q to finish): ")
            if ans.strip().lower() == "q":
                break
            print("Reading...")
            try:
                seen = scan(ser)
            except (reader.serial.SerialException, OSError):
                print("Lost contact with the reader. Reconnecting...")
                try:
                    ser.close()
                except Exception:
                    pass
                time.sleep(2)
                ser = connect(settings["POWER_DBM"], settings["READER_PORT"])
                continue
            if not seen:
                print("No card was read. Move it a bit, or flip it over, then try again.")
                continue
            if len(seen) > 1:
                print("More than one card was read. Keep only ONE card near the reader.")
                continue
            epc = next(iter(seen))
            if epc in cards:
                print("This card is already %s (%s)." % (cards[epc], names.get(cards[epc], "unknown element")))
                if guided:
                    print("It was left unchanged; this scan did not use a slot in the new-strip plan.")
                    continue
                if input("Change it? (y/n): ").strip().lower() != "y":
                    continue
            sym = next_symbol if guided else ask_element()
            cards[epc] = sym
            common.save_cards(cards)
            print("Saved: %s (%s).  Write '%s' on the card now so you don't mix it up." % (names[sym], sym, sym))
            if guided:
                remaining[sym] -= 1
    except KeyboardInterrupt:
        pass
    finally:
        try:
            ser.close()
        except Exception:
            pass

    show_counts()
    print("Finished. Your cards are saved in cards.json")


if __name__ == "__main__":
    main()
