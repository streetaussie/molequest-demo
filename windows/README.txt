MOLEQUEST FOR WINDOWS — CHECKPOINT 10
====================================
For 64-bit Windows 10 or 11. Extract the whole ZIP before opening any files.

FIRST RUN
1. Connect to the internet. Open REGISTER_CARDS.bat to register your cards.
   The first launch downloads a portable Python runtime and pyserial into
   this folder. No separate Python installation is required.
2. Plug in the USB reader. If Windows does not recognize it, install the
   CH340 driver from the chip vendor, then reconnect it:
   https://www.wch-ic.com/downloads/CH341SER_EXE.html
3. Sort the labeled cards in the guided order shown by the registration tool,
   and place only one card on the reader at a time. Choose M for manual
   assignment if the order differs. Type q when finished.
4. Open START_GAME.bat. The game opens in your default browser. Keep the
   command window open while playing; close it to stop the game.

The guided order uses H x8, C x4, N x2, O x6, P x4, S x5, F x5, Cl x6,
B x5, Si x5, Br x5 and I x5. Manual assignment works for other inventories.
Cards are saved locally in cards.json. They are not sent anywhere.

If the reader is not found, check its Windows COM port in Device Manager.
Enter it in settings.txt as READER_PORT = COM3 (use the actual port), then
restart. Leave it blank to detect a CH340 automatically. The default reader
power is 12 dBm. Internet is needed for the initial setup only.

To try the game without cards, run START_GAME.bat before registering cards.
The browser then provides virtual cards. Keep this folder together when moving it.
