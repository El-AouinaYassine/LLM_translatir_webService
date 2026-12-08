const $ = (id) => document.getElementById(id);
const DEFAULT_URL = "http://localhost:8080/translator-restfull-webservice-1.0-SNAPSHOT/api/translator/translate";
const say = (m, kind = "info") => { $("status").dataset.kind = kind; $("status").textContent = m; };
let busy = false;

// Derives every control and output state from the current content
function render() {
  const text = $("text").value;
  const hasResult = !!$("result").textContent;
  $("count").textContent = text ? `${text.length} characters` : "";
  $("clear").disabled = busy || (!text && !hasResult);
  $("translate").disabled = busy;
  $("translate").setAttribute("aria-busy", busy);
  $("translate").querySelector("span").textContent = busy ? "Translating" : "Translate";
  $("loading").hidden = !busy;
  $("empty").hidden = busy || hasResult;
  $("speak").disabled = $("copy").disabled = !hasResult;
}
const openSettings = () => { $("settings").open = true; $("settings").scrollIntoView({ block: "nearest" }); };

async function loadSettings() {
  const local = await chrome.storage.local.get(["url", "user"]);
  const session = await chrome.storage.session.get("pass");
  $("url").value = local.url || DEFAULT_URL;
  $("user").value = local.user || "";
  $("pass").value = session.pass || "";
}
$("url").onchange = () => chrome.storage.local.set({ url: $("url").value.trim() });
$("user").onchange = () => chrome.storage.local.set({ user: $("user").value.trim() });
$("pass").onchange = () => chrome.storage.session.set({ pass: $("pass").value });

function basicAuth(user, pass) {
  const bytes = new TextEncoder().encode(`${user}:${pass}`);
  return "Basic " + btoa(String.fromCharCode(...bytes));
}

async function translate() {
  const text = $("text").value.trim();
  if (!text) return say("Enter or select some text first.", "error");
  say("");
  $("done").textContent = "";
  $("result").textContent = "";
  speechSynthesis.cancel();
  busy = true;
  render();
  try {
    const res = await fetch($("url").value.trim(), {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json", Authorization: basicAuth($("user").value.trim(), $("pass").value) },
      body: JSON.stringify({ text, sourceLanguage: $("source").value, targetLanguage: "Moroccan Darija" }),
    });
    if (res.status === 401) throw new Error("Wrong username or password (401). Check Settings.");
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    $("result").textContent = (await res.json()).translatedText;
    $("done").textContent = "Done";
  } catch (e) {
    say(e instanceof TypeError ? "Cannot reach the service. Is the server running?" : e.message, "error");
    if (e.message.includes("(401)")) openSettings();
  } finally {
    busy = false;
    render();
  }
}
$("translate").onclick = translate;
$("text").oninput = () => { say(""); render(); };
$("text").onkeydown = (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !busy) { e.preventDefault(); translate(); }
};
$("clear").onclick = () => {
  recognition?.abort();
  speechSynthesis.cancel();
  $("text").value = $("result").textContent = $("done").textContent = "";
  say("");
  render();
  $("text").focus();
};
$("copy").onclick = async () => {
  const label = $("copy").querySelector("span");
  try {
    await navigator.clipboard.writeText($("result").textContent);
    label.textContent = "Copied";
    setTimeout(() => { label.textContent = "Copy"; }, 1500);
  } catch {
    say("Could not copy. Select the translation and copy it manually.", "error");
  }
};
$("openSettings").onclick = () => {
  if ($("settings").open) $("settings").open = false;
  else { openSettings(); $("url").focus(); }
};

const speakLabel = (t) => { $("speak").querySelector("span").textContent = t; };
$("speak").onclick = () => {
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return speakLabel("Read aloud"); }
  const text = $("result").textContent;
  if (!text) return;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("ar"));
  if (!voice) return say("No Arabic voice found. Install one in your system settings.", "error");
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.onend = u.onerror = () => speakLabel("Read aloud");
  speakLabel("Stop");
  speechSynthesis.speak(u);
};

let recognition = null;
const micState = (on) => {
  $("mic").setAttribute("aria-pressed", on);
  $("mic").querySelector("span").textContent = on ? "Stop" : "Dictate";
};
$("mic").onclick = () => {
  if (recognition) return recognition.stop();
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return say("Voice input is not supported in this browser.", "error");
  const r = recognition = new Recognition();
  r.lang = { English: "en-US", French: "fr-FR", Spanish: "es-ES" }[$("source").value];
  r.onresult = (e) => { $("text").value = e.results[0][0].transcript; render(); translate(); };
  r.onerror = (e) => {
    if (e.error === "not-allowed") {
      say("Allow the microphone in the tab that opened, then try again.", "error");
      window.open(chrome.runtime.getURL("mic.html"));
    } else if (e.error !== "aborted") say("Voice input error: " + e.error, "error");
  };
  say("Listening…");
  r.onend = () => { recognition = null; micState(false); if ($("status").textContent === "Listening…") say(""); };
  micState(true);
  r.start();
};

let lastAt = 0;
function usePending(p) {
  if (!p || p.at <= lastAt) return;
  lastAt = p.at;
  $("text").value = p.text;
  say("");
  render();
  if (p.translate) translate();
}
const ready = loadSettings();
ready.then(async () => usePending((await chrome.storage.session.get("pending")).pending));
chrome.storage.session.onChanged.addListener((c) => { if (c.pending) ready.then(() => usePending(c.pending.newValue)); });
speechSynthesis.getVoices();
render();
