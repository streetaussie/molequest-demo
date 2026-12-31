"""
Shared helpers for Mole-Quest: settings, elements and the card list.
You do not need to edit this file.
"""
import json
import os
import re
import shutil

PROGRAM = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(PROGRAM)                      # the MoleQuest folder
SETTINGS_FILE = os.path.join(ROOT, "settings.txt")
CARDS_FILE = os.path.join(ROOT, "cards.json")
BACKUP_FILE = os.path.join(ROOT, "cards.backup.json")
ELEMENTS_FILE = os.path.join(PROGRAM, "elements.json")

DEFAULTS = {"POWER_DBM": 12.0, "READ_MODE": "multi", "HOLD_SECONDS": 2.5, "READER_PORT": ""}
ELEMENT_FIELDS = ["name", "color", "textColor", "radius", "mass", "number",
                  "valenceElectrons", "config", "lonePairs", "unpaired", "usuallyBonds"]


class SetupError(Exception):
    """A problem the user can fix. The message is written for them."""


def load_settings():
    """Read settings.txt. Returns (settings, warnings). Never crashes on a typing mistake."""
    s, warn = dict(DEFAULTS), []
    if not os.path.exists(SETTINGS_FILE):
        warn.append("settings.txt not found, using the normal settings.")
        return s, warn
    try:
        with open(SETTINGS_FILE, encoding="utf-8-sig") as f:
            text = f.read()
    except OSError as e:
        return s, ["Could not read settings.txt (%s), using the normal settings." % e]
    for n, line in enumerate(text.splitlines(), 1):
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        if "=" not in line:
            warn.append("settings.txt line %d: expected NAME = value, skipped." % n)
            continue
        key, val = [x.strip() for x in line.split("=", 1)]
        key = key.upper()
        if key not in DEFAULTS:
            warn.append("settings.txt line %d: unknown setting %s, skipped." % (n, key))
            continue
        try:
            if key == "READER_PORT":
                val = val.upper()
                if val and not re.fullmatch(r"COM[1-9][0-9]*", val):
                    raise ValueError
            elif key == "READ_MODE":
                val = val.lower()
                if val not in ("multi", "single"):
                    raise ValueError
            else:
                val = float(val)
        except ValueError:
            warn.append("settings.txt line %d: '%s' is not a valid value for %s, using %s." % (n, val, key, DEFAULTS[key]))
            continue
        if key == "POWER_DBM" and not 0 <= val <= 26:
            warn.append("settings.txt: POWER_DBM must be between 0 and 26, using %s." % DEFAULTS[key])
            continue
        if key == "HOLD_SECONDS" and not 0.5 <= val <= 30:
            warn.append("settings.txt: HOLD_SECONDS must be between 0.5 and 30, using %s." % DEFAULTS[key])
            continue
        s[key] = val
    return s, warn


def load_elements():
    """Read program/elements.json. Returns (elements dict, bond lengths dict, raw text)."""
    try:
        with open(ELEMENTS_FILE, encoding="utf-8") as f:
            raw = f.read()
        data = json.loads(raw)
    except (OSError, ValueError) as e:
        raise SetupError("program/elements.json cannot be read: %s" % e)
    els = data.get("elements")
    if not isinstance(els, dict) or not els:
        raise SetupError("program/elements.json has no 'elements' list.")
    for sym, e in els.items():
        missing = [k for k in ELEMENT_FIELDS if k not in e]
        if missing:
            raise SetupError("Element %s in elements.json is missing: %s" % (sym, ", ".join(missing)))
    return els, data.get("bondLengths", {}), raw


def _no_duplicates(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise ValueError("the card ID %s is written twice" % k)
        out[k] = v
    return out


def load_cards(elements, keep_all=False):
    """Read cards.json. Returns (cards, problems). Raises SetupError if the file is broken.
    The game uses only the good entries. The registration tool uses keep_all=True so that
    it never deletes an entry it does not understand."""
    if not os.path.exists(CARDS_FILE):
        return {}, []
    try:
        with open(CARDS_FILE, encoding="utf-8-sig") as f:
            raw = json.load(f, object_pairs_hook=_no_duplicates)
    except json.JSONDecodeError as e:
        raise SetupError("cards.json has a typing mistake near line %d (%s).\n"
                         "Check the commas and quotation marks there, or copy cards.backup.json over it." % (e.lineno, e.msg))
    except ValueError as e:
        raise SetupError("cards.json: %s. Delete one of the two lines." % e)
    except OSError as e:
        raise SetupError("cards.json cannot be read: %s" % e)
    if not isinstance(raw, dict):
        raise SetupError("cards.json must be a list of  \"card ID\": \"element\"  lines.")
    cards, problems = {}, []
    for epc, sym in raw.items():
        eid = str(epc).strip().upper()
        if not re.fullmatch(r"[0-9A-F]{8,}", eid):
            problems.append("Card ID %s does not look like a real tag ID, ignored." % epc)
            if keep_all:
                cards[epc] = sym
        elif eid in cards:
            problems.append("Card ID %s is listed twice, ignored the second one." % eid)
        elif sym not in elements:
            problems.append("Card %s is set to '%s', which is not in elements.json, ignored." % (eid, sym))
            if keep_all:
                cards[eid] = sym
        else:
            cards[eid] = sym
    return cards, problems


def save_cards(cards, state={"backed_up": False}):
    """Save cards.json. Keeps one backup of the file as it was before this run changed it."""
    if not state["backed_up"] and os.path.exists(CARDS_FILE):
        shutil.copyfile(CARDS_FILE, BACKUP_FILE)
        state["backed_up"] = True
    tmp = CARDS_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(cards, f, indent=2)
    os.replace(tmp, CARDS_FILE)


def counts_text(cards, elements):
    c = {e: 0 for e in elements}
    for e in cards.values():
        c[e] = c.get(e, 0) + 1
    return ", ".join("%s %d" % (e, c[e]) for e in elements)
