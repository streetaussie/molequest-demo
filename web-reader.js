// USB reader and portable card lists for the MoleQuest browser game.
(() => {
  const symbols = ["H", "C", "N", "O", "P", "S", "F", "Cl", "B", "Si", "Br", "I"];
  const holdMs = 2500;
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("").toUpperCase();

  function cardList(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid card list");
    const result = new Map();
    for (const [rawId, rawElement] of Object.entries(value)) {
      const id = rawId.trim().toUpperCase();
      const element = String(rawElement).trim();
      if (!/^(?:[0-9A-F]{2}){4,64}$/.test(id) || !symbols.includes(element) || result.has(id)) {
        throw new Error("Invalid card list");
      }
      result.set(id, element);
    }
    if (!result.size || result.size > 500) throw new Error("Invalid card list");
    return result;
  }

  function packCards(cards) {
    const bytes = [];
    for (const [id, element] of cards) {
      bytes.push(id.length / 2);
      for (let i = 0; i < id.length; i += 2) bytes.push(parseInt(id.slice(i, i + 2), 16));
      bytes.push(symbols.indexOf(element));
    }
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function unpackCards(encoded) {
    const raw = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const result = Object.create(null);
    let i = 0;
    while (i < bytes.length) {
      const length = bytes[i++];
      if (length < 4 || length > 64 || i + length >= bytes.length) throw new Error("Invalid play link");
      const id = hex(bytes.slice(i, i + length));
      i += length;
      const element = symbols[bytes[i++]];
      if (!element || Object.hasOwn(result, id)) throw new Error("Invalid play link");
      result[id] = element;
    }
    return cardList(result);
  }

  function frame(command, parameters = []) {
    const body = [0, command, parameters.length >> 8, parameters.length & 255, ...parameters];
    return Uint8Array.from([0xBB, ...body, body.reduce((sum, b) => sum + b, 0) & 255, 0x7E]);
  }

  function create() {
    let cards = new Map(), seen = new Map(), incoming = new Uint8Array();
    let port = null, writer = null, streamReader = null, readDone = null, timer = null;
    let running = false, busy = false, closing = false, notice = "";
    const supported = () => window.isSecureContext && "serial" in navigator;

    function refresh() {
      const unknown = Array.from(seen.keys()).some(id => !cards.has(id));
      let status = notice;
      if (running) status = unknown ? "Reader connected · unrecognized card" : "Reader connected";
      else if (!status) status = !supported() ? "Use Chrome or Edge on a computer for the reader." :
        cards.size ? "Reader disconnected · " + cards.size + " cards ready" : "Open a play link or load cards.json to use the reader.";
      document.querySelectorAll("[data-reader-status]").forEach(el => { if (el.textContent !== status) el.textContent = status; });
      const header = document.getElementById("rd");
      if (header && header.textContent !== status) header.textContent = status;
      document.querySelectorAll("[data-reader-connect]").forEach(el => {
        const label = busy ? "Connecting…" : running ? "Disconnect Reader" : "Connect Reader";
        if (el.textContent !== label) el.textContent = label;
        el.disabled = busy || !supported();
      });
      document.querySelectorAll("[data-reader-share]").forEach(el => { el.disabled = !cards.size; });
    }

    function consume(chunk) {
      const joined = new Uint8Array(incoming.length + chunk.length);
      joined.set(incoming); joined.set(chunk, incoming.length);
      let i = 0;
      while (i < joined.length) {
        if (joined[i] !== 0xBB) { i++; continue; }
        if (joined.length - i < 5) break;
        const length = (joined[i + 3] << 8) | joined[i + 4];
        if (length > 4096) { i++; continue; }
        const end = i + 5 + length;
        if (end + 2 > joined.length) break;
        if (joined[end + 1] !== 0x7E) { i++; continue; }
        if (joined[i + 1] === 2 && joined[i + 2] === 0x22 && length >= 6) {
          const id = hex(joined.slice(i + 8, end - 2));
          if (id) seen.set(id, performance.now());
        }
        i = end + 2;
      }
      incoming = joined.slice(i);
    }

    async function readLoop(selected) {
      let reader;
      try {
        reader = selected.readable.getReader();
        streamReader = reader;
        while (running) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) consume(value);
        }
      } catch (_) {
        // A removed reader ends the connection below.
      } finally {
        if (reader) reader.releaseLock();
        streamReader = null;
        if (running) setTimeout(() => { void close("Reader disconnected. Connect it again to continue."); }, 0);
      }
    }

    async function scan() {
      if (!running) return;
      try {
        await writer.write(frame(0x27, [0x22, 0, 0x1E]));
        if (running) timer = setTimeout(scan, 1100);
      } catch (_) {
        if (running) void close("Reader disconnected. Connect it again to continue.");
      }
    }

    async function close(message = "") {
      if (closing) return;
      closing = true; running = false;
      clearTimeout(timer);
      if (streamReader) { try { await streamReader.cancel(); } catch (_) {} }
      if (readDone) { try { await readDone; } catch (_) {} }
      if (writer) { try { writer.releaseLock(); } catch (_) {} }
      const selected = port;
      port = writer = streamReader = readDone = null;
      if (selected) { try { await selected.close(); } catch (_) {} }
      seen.clear(); incoming = new Uint8Array();
      notice = message; busy = closing = false; refresh();
    }

    async function connect(previouslyAllowed) {
      if (busy || running || closing || !supported()) return;
      busy = true; notice = ""; refresh();
      try {
        const selected = previouslyAllowed || await navigator.serial.requestPort();
        await selected.open({ baudRate: 115200 });
        port = selected;
        writer = selected.writable.getWriter();
        running = true;
        readDone = readLoop(selected);
        // Match the 12 dBm reader setting in the desktop checkpoint.
        await writer.write(frame(0xB6, [0x04, 0xB0]));
        if (running) timer = setTimeout(scan, 350);
      } catch (error) {
        await close(error.name === "NotFoundError" ? "Reader selection cancelled." :
          "Could not connect. Check the USB reader and try again.");
      } finally {
        busy = false; refresh();
      }
    }

    function board() {
      const now = performance.now();
      for (const [id, time] of seen) if (now - time > holdMs) seen.delete(id);
      const ids = Array.from(seen.keys()).sort();
      refresh();
      return { cards: ids.filter(id => cards.has(id)).map(id => ({ id, element: cards.get(id) })),
        legal: ids.every(id => cards.has(id)) };
    }

    function shareUrl() {
      const url = new URL(location.href);
      url.search = "?v=reader1";
      url.hash = "cards=v1." + packCards(cards);
      return url.toString();
    }

    async function copyLink() {
      if (!cards.size) return;
      const url = shareUrl();
      try {
        await navigator.clipboard.writeText(url);
        notice = "Play link copied."; refresh();
      } catch (_) {
        window.prompt("Copy this play link", url);
      }
    }

    function init() {
      const fragment = new URLSearchParams(location.hash.slice(1)).get("cards");
      if (fragment) {
        try {
          if (!fragment.startsWith("v1.")) throw new Error("Unknown link version");
          cards = unpackCards(fragment.slice(3));
        } catch (_) { notice = "This play link has an invalid card list."; }
      }
      const input = document.createElement("input");
      input.type = "file"; input.accept = ".json,application/json"; input.hidden = true;
      document.body.appendChild(input);
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        try {
          cards = cardList(JSON.parse(await file.text()));
          history.replaceState(null, "", shareUrl());
          notice = "Card list loaded. Copy the play link to share it.";
        } catch (_) { notice = "Could not read that cards.json file."; }
        input.value = ""; refresh();
      };
      document.addEventListener("click", event => {
        const target = event.target.closest("[data-reader-connect], [data-reader-import], [data-reader-share]");
        if (!target || target.disabled) return;
        if (target.hasAttribute("data-reader-connect")) {
          if (running) void close("Reader disconnected.");
          else void connect();
        } else if (target.hasAttribute("data-reader-import")) input.click();
        else void copyLink();
      });
      refresh();
      if (supported()) {
        // Reconnect a previously approved CH340 when there is only one match.
        navigator.serial.getPorts().then(ports => {
          const matches = ports.filter(p => p.getInfo().usbVendorId === 0x1A86);
          if (matches.length === 1 && !busy && !running) void connect(matches[0]);
        }).catch(() => {});
      }
    }
    return { init, refresh, board, isConnected: () => running };
  }

  window.MoleQuestReader = { create };
})();
