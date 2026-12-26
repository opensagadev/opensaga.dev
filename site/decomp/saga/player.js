// The web player on saga's page. WebAssembly threads need an isolated page, which
// coi-serviceworker.js provides after one reload, so nothing of this starts before
// someone asks to play: with the button, or with ?play or ?obb= in the address.
const query = new URLSearchParams(location.search);
const initialObbUrl = query.get("obb");
const openPlayer = document.getElementById("open-player");
const playSection = document.getElementById("play");
const launcher = document.getElementById("launcher");
const game = document.getElementById("game");
const gameFrame = document.getElementById("game-frame");
const gameCanvas = document.getElementById("canvas");
const fullscreenToggle = document.getElementById("fullscreen-toggle");
const muteToggle = document.getElementById("mute-toggle");
const volumeInput = document.getElementById("volume");
const fileInput = document.getElementById("obb-file");
const urlForm = document.getElementById("url-form");
const urlInput = document.getElementById("obb-url");
const urlSubmit = document.getElementById("url-submit");
const localObbLoad = document.getElementById("local-obb-load");
const status = document.getElementById("status");
const statusText = document.getElementById("status-text");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const runtimeError = document.getElementById("runtime-error");
const obbName = "main.1060.com.wb.lego.tcs.obb";
let resolveRuntime;
let rejectRuntime;
let started = false;
let sagaRuntimeReady = false;
let runtimeLoadStarted = false;
let loadedObb = null;
let detectedObbUrl = null;
const runtimeReady = new Promise((resolve, reject) => {
    resolveRuntime = resolve;
    rejectRuntime = reject;
});

function setStatus(message, isError = false, isReady = false) {
    statusText.textContent = message;
    loadingStatus.textContent = message;
    status.classList.toggle("error", isError);
    status.classList.toggle("ready", isReady);
    if (isError) playSection.classList.remove("loading-game");
}

function setBusy(busy) {
    fileInput.disabled = busy;
    urlInput.disabled = busy;
    urlSubmit.disabled = busy;
    localObbLoad.disabled = busy;
}

function showRuntimeError(error) {
    const message = error instanceof Error ? error.message : String(error);
    runtimeError.textContent = message;
    runtimeError.hidden = false;
    console.error(error);
}

async function readResponse(response, label) {
    const size = Number(response.headers.get("content-length"));
    if (!response.body || !Number.isSafeInteger(size) || size <= 0) {
        return response.arrayBuffer();
    }
    const reader = response.body.getReader();
    const output = new Uint8Array(size);
    let offset = 0;
    while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        if (offset + chunk.byteLength > output.byteLength) {
            throw new Error("The OBB was larger than the server reported.");
        }
        output.set(chunk, offset);
        offset += chunk.byteLength;
        loadingProgress.value = offset / size;
        setStatus(`${label} ${Math.floor(offset * 100 / size)}%`);
    }
    if (offset !== size) throw new Error("The OBB transfer was incomplete.");
    return output.buffer;
}

async function loadObb(load, label) {
    playSection.classList.add("loading-game");
    setBusy(true);
    loadingProgress.removeAttribute("value");
    setStatus("Preparing game...");
    try {
        await ensureRuntimeLoaded();
        setStatus(label);
        const buffer = await load();
        if (!buffer.byteLength) throw new Error("The selected OBB is empty.");
        loadedObb = buffer;
        loadingProgress.value = 1;
        startGame();
    } catch (error) {
        loadedObb = null;
        setBusy(false);
        setStatus(error instanceof Error ? error.message : String(error), true);
        throw error;
    }
}

function startGame() {
    if (started || loadedObb === null) return;
    started = true;
    setBusy(true);
    setStatus("Starting game…");
    try {
        const buffer = loadedObb;
        loadedObb = null;
        Module.FS.mkdirTree("/res");
        Module.FS.writeFile(`/res/${obbName}`, new Uint8Array(buffer), { canOwn: true });
        // SDL reads the canvas CSS size when it creates the window, so show it first.
        launcher.hidden = true;
        game.hidden = false;
        playSection.classList.remove("loading-game");
        gameCanvas.focus();
        updateFocusHint();
        applyCanvasSize();
        applyVolume();
        Module.callMain([]);
    } catch (error) {
        started = false;
        launcher.hidden = false;
        game.hidden = true;
        setBusy(false);
        setStatus(error instanceof Error ? error.message : String(error), true);
        throw error;
    }
}

async function fetchUrl(url, label) {
    const source = new URL(url, location.href);
    if (source.protocol !== "http:" && source.protocol !== "https:") {
        throw new Error("The OBB URL must use HTTP or HTTPS.");
    }
    let response;
    try {
        response = await fetch(source.href, { credentials: "omit" });
    } catch (error) {
        throw new Error("The OBB download could not be reached. Check the URL and that its server allows cross-origin downloads, or select a local OBB file.");
    }
    if (!response.ok) throw new Error(`OBB download failed: HTTP ${response.status}`);
    if ((response.headers.get("content-type") || "").includes("text/html")) {
        throw new Error("The URL returned a web page instead of an OBB.");
    }
    return readResponse(response, label);
}

async function loadInitialObb() {
    const queryObb = initialObbUrl;
    if (queryObb) {
        urlInput.value = queryObb;
        try {
            const resolvedUrl = new URL(queryObb, location.href);
            await loadObb(() => fetchUrl(resolvedUrl, "Downloading OBB..."), "Downloading OBB...");
        } catch (error) {
            setBusy(false);
            setStatus(error instanceof Error ? error.message : String(error), true);
        }
        return;
    }

    const rootObb = new URL(`../${obbName}`, location.href);
    try {
        const available = await fetch(rootObb, { method: "HEAD", cache: "no-store" });
        if (!available.ok) {
            setStatus("Choose an OBB to load.", false, true);
            return;
        }
        detectedObbUrl = rootObb;
        localObbLoad.hidden = false;
        setStatus("Local OBB detected — load it when ready.", false, true);
    } catch (error) {
        setBusy(false);
        setStatus("Choose an OBB to load.", false, true);
        console.debug("No web-root OBB was available.", error);
    }
}

fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
        await loadObb(() => readResponse(new Response(file, {
            headers: { "Content-Length": String(file.size) },
        }), "Loading file..."), "Loading file...");
    } catch (error) {
        console.error(error);
    }
});

urlForm.addEventListener("submit", async event => {
    event.preventDefault();
    setBusy(true);
    try {
        const resolvedUrl = new URL(urlInput.value, location.href);
        await loadObb(() => fetchUrl(resolvedUrl, "Downloading OBB…"), "Downloading OBB…");
    } catch (error) {
        setBusy(false);
        setStatus(error instanceof Error ? error.message : String(error), true);
        console.error(error);
    }
});

localObbLoad.addEventListener("click", async () => {
    if (detectedObbUrl === null) return;
    try {
        await loadObb(() => fetchUrl(detectedObbUrl, "Loading OBB…"), "Loading OBB…");
    } catch (error) {
        console.error(error);
    }
});

function backToLauncher() {
    history.replaceState(null, "", "./?play#play");
    location.reload();
}
for (const id of ["leave-game", "loading-back"]) document.getElementById(id).addEventListener("click", backToLauncher);

// Older saga builds predate these exports; the player still works without them.
function hasExport(name) {
    return sagaRuntimeReady && typeof Module[name] === "function";
}

// The page owns the canvas layout; the engine resizes its drawing buffer to match.
let canvasSize = null;
function applyCanvasSize() {
    if (canvasSize !== null && hasExport("_saga_set_canvas_size")) Module._saga_set_canvas_size(...canvasSize);
}
const canvasObserver = new ResizeObserver(([entry]) => {
    const box = entry.devicePixelContentBoxSize?.[0];
    const width = box ? box.inlineSize : Math.round(entry.contentRect.width * devicePixelRatio);
    const height = box ? box.blockSize : Math.round(entry.contentRect.height * devicePixelRatio);
    if (width <= 0 || height <= 0) return;
    canvasSize = [width, height];
    applyCanvasSize();
});
try {
    canvasObserver.observe(gameCanvas, { box: "device-pixel-content-box" });
} catch {
    canvasObserver.observe(gameCanvas);
}

const volumeKey = "opensaga.play.volume";
const mutedKey = "opensaga.play.muted";
try {
    const savedVolume = localStorage.getItem(volumeKey);
    if (savedVolume !== null) volumeInput.value = savedVolume;
    muteToggle.setAttribute("aria-pressed", String(localStorage.getItem(mutedKey) === "1"));
} catch {
    // Storage can be unavailable; the defaults still work.
}

function applyVolume() {
    const muted = muteToggle.getAttribute("aria-pressed") === "true";
    const label = muted ? "Unmute" : "Mute";
    muteToggle.setAttribute("aria-label", label);
    muteToggle.title = label;
    if (hasExport("_saga_set_volume")) Module._saga_set_volume(muted ? 0 : Number(volumeInput.value) / 100);
    try {
        localStorage.setItem(volumeKey, volumeInput.value);
        localStorage.setItem(mutedKey, muted ? "1" : "0");
    } catch {
        // Storage can be unavailable; the current session still applies the volume.
    }
}
volumeInput.addEventListener("input", () => {
    if (Number(volumeInput.value) > 0) muteToggle.setAttribute("aria-pressed", "false");
    applyVolume();
});
muteToggle.addEventListener("click", () => {
    muteToggle.setAttribute("aria-pressed", String(muteToggle.getAttribute("aria-pressed") !== "true"));
    applyVolume();
});
applyVolume();

fullscreenToggle.addEventListener("click", () => {
    if (document.fullscreenElement) {
        void document.exitFullscreen();
    } else {
        gameFrame.requestFullscreen().catch(showRuntimeError);
    }
});
document.addEventListener("fullscreenchange", () => {
    fullscreenToggle.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
    gameCanvas.focus();
});
// SDL handles keys on the game thread, too late to cancel the browser's
// default action, so stop keys the page would otherwise scroll with.
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space",
    "PageUp", "PageDown", "Home", "End", "Backspace"]);
gameCanvas.addEventListener("keydown", event => {
    if (scrollKeys.has(event.code)) event.preventDefault();
});

// Tell players when the keyboard reaches the game; SDL only listens on the canvas.
const focusHint = document.getElementById("focus-hint");
function updateFocusHint() {
    const focused = document.activeElement === gameCanvas;
    focusHint.hidden = game.hidden;
    focusHint.classList.toggle("active", focused);
    focusHint.textContent = focused ? "Keyboard goes to the game" : "Click the game to use the keyboard";
}
gameCanvas.addEventListener("focus", updateFocusHint);
gameCanvas.addEventListener("blur", updateFocusHint);

// Phones without element fullscreen (iOS Safari) keep the windowed player.
fullscreenToggle.hidden = !document.fullscreenEnabled;

var Module = {
    canvas: gameCanvas,
    noInitialRun: true,
    print: (...args) => console.log(...args),
    printErr: (...args) => console.error(...args),
    setStatus(message) {
        if (started && message) setStatus(message);
    },
    onRuntimeInitialized() {
        sagaRuntimeReady = true;
        resolveRuntime();
    },
    onAbort: showRuntimeError,
};

window.addEventListener("error", event => { if (started) showRuntimeError(event.error || event.message); });
window.addEventListener("unhandledrejection", event => { if (started) showRuntimeError(event.reason); });
gameCanvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    showRuntimeError("The WebGL context was lost. Reload the page to restart the game.");
});
gameCanvas.addEventListener("webglcontextcreationerror", event => {
    showRuntimeError(`WebGL context creation failed: ${event.statusMessage || "unknown browser error"}`);
});

function ensureRuntimeLoaded() {
    if (runtimeLoadStarted) return runtimeReady;
    if (!window.crossOriginIsolated) {
        return Promise.reject(new Error("The isolated WebAssembly runtime is not ready. Reload the page once setup completes."));
    }
    runtimeLoadStarted = true;
    const runtimeScript = document.createElement("script");
    // Keep pthread worker URLs inside the isolation service worker scope.
    runtimeScript.src = "./saga.js";
    runtimeScript.async = true;
    runtimeScript.addEventListener("error", () => {
        const error = new Error("The WebAssembly build could not be loaded.");
        setStatus(error.message, true);
        rejectRuntime(error);
    });
    document.head.append(runtimeScript);
    return runtimeReady;
}

function open() {
    openPlayer.hidden = true;
    launcher.hidden = false;
    if (initialObbUrl) playSection.classList.add("loading-game");
    setBusy(true);
    setStatus("Preparing browser runtime...");
    history.replaceState(null, "", `?${query.has("play") || initialObbUrl ? query : "play"}#play`); // for the reload
    const isolation = document.createElement("script");
    isolation.src = "./coi-serviceworker.js";
    isolation.addEventListener("load", () => {
        window.sagaIsolationReady.then(() => {
            setBusy(false);
            return loadInitialObb();
        }).catch(error => {
            setBusy(true);
            setStatus(error instanceof Error ? error.message : String(error), true);
        });
    });
    isolation.addEventListener("error", () => setStatus("The player could not be loaded. Reload the page to try again.", true));
    document.head.append(isolation);
}
openPlayer.addEventListener("click", open);
if (query.has("play") || initialObbUrl) open();
