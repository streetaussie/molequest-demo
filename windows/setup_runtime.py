"""Download the pinned, pure Python serial library for the portable runtime."""
import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

try:
    with urlopen("https://pypi.org/pypi/pyserial/3.5/json", timeout=60) as response:
        release = json.load(response)
    wheel = next(item for item in release["urls"] if item["filename"].endswith(".whl"))
    with urlopen(wheel["url"], timeout=60) as response:
        data = response.read()
    with ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(Path(__file__).resolve().parent / "runtime")
except Exception as exc:
    print("Could not prepare the serial library:", exc)
    raise SystemExit(1)
