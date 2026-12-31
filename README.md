# MoleQuest

## Windows with the physical reader

[Download MoleQuest Windows, checkpoint 10](https://github.com/streetaussie/molequest-demo/raw/refs/heads/main/downloads/MoleQuest-Windows-checkpoint-10.zip)

For 64-bit Windows 10/11: extract the ZIP, open `REGISTER_CARDS.bat` to register the labeled cards, then open `START_GAME.bat`. The first launch downloads a portable Python runtime and pyserial, so it needs internet once. The package includes an empty card list; registration is saved locally. See the included README for reader setup and the optional CH340 driver.

The source for this package is in [windows/](./windows/). Keep the extracted folder together.

## Browser demo

Play the current MoleQuest browser demo: **https://streetaussie.github.io/molequest-demo/?v=20261224**

The demo runs in a browser on desktop, tablet, and phone. It uses virtual element cards, so no RFID reader or registered card data is needed. Choose Classic, Stage Challenge, or Discovery Missions from the start screen. The molecule guide lists supported card combinations and formulas, and can be reopened during play.

The game screen places the molecule model and information together in one display. The site caches its files after the first successful load and can then open offline. On iPhone or iPad, use **Share → Add to Home Screen → Open as Web App**.

This public browser demo contains no registered RFID tag IDs or reader settings. The Windows download above supports the physical reader; card registration stays local.
