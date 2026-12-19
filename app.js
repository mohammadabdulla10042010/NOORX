const $ = id => document.getElementById(id);
const messagesEl = $("messages");
const input = $("messageInput");
const endpointInput = $("apiEndpoint");
const languageSelect = $("language");
const connection = $("connection");
const DEFAULT_ENDPOINT = "https://noorix-ai-api.mohammadabdulla10042010.workers.dev";
const HISTORY_KEY = "noorix_chat_history_v2";
let history = [];

function addMessage(text, who) {
  const el = document.createElement("article");
  el.className = `bubble ${who}`;
  const label = document.createElement("small");
  label.textContent = who === "bot" ? "NOORIX" : "YOU";
  const p = document.createElement("p");
  p.textContent = text;
  el.append(label, p);
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return el;
}
function saveHistory() {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-30))); } catch {}
}
function renderHistory() {
  messagesEl.replaceChildren();
  if (!history.length) {
    addMessage("Hello! Vanakkam! I'm NOORIX. Type or use the mic to talk with me.", "bot");
    return;
  }
  history.forEach(item => addMessage(item.content, item.role === "user" ? "user" : "bot"));
}
try {
  const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  if (Array.isArray(saved)) history = saved.filter(x => x && ["user", "assistant"].includes(x.role) && typeof x.content === "string").slice(-30);
} catch { history = []; }
renderHistory();

function endpoint() { return endpointInput.value.trim() || DEFAULT_ENDPOINT; }
async function checkAI() {
  if (!navigator.onLine) {
    connection.textContent = "● Offline";
    connection.style.color = "#ffd18a";
    return;
  }
  connection.textContent = "● Checking AI";
  try {
    const response = await fetch(endpoint(), { method: "GET", cache: "no-store" });
    const data = await response.json();
    if (!response.ok || data.ok !== true) throw new Error("Health check failed");
    connection.textContent = "● AI Online";
    connection.style.color = "#a9d8c1";
  } catch {
    connection.textContent = "● AI Unavailable";
    connection.style.color = "#ffd18a";
  }
}
window.addEventListener("online", checkAI);
window.addEventListener("offline", checkAI);
checkAI();

function localReply(raw) {
  const s = raw.toLowerCase().trim();
  const lang = languageSelect.value;
  if (/^(hi|hello|hey|வணக்கம்|ஹாய்)/.test(s))
    return lang === "en" ? "Hello! How can I help you?" : lang === "ta" ? "வணக்கம்! நான் NOORIX. என்ன உதவி வேண்டும்?" : "வணக்கம்! Hello! என்ன செய்ய உதவ வேண்டும்?";
  if (s.includes("time") || s.includes("நேரம்")) {
    const t = new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    return lang === "en" ? `The time is ${t}.` : `இப்போது நேரம் ${t}.`;
  }
  if (s.includes("date") || s.includes("தேதி")) {
    const d = new Date().toLocaleDateString();
    return lang === "en" ? `Today's date is ${d}.` : `இன்றைய தேதி ${d}.`;
  }
  return lang === "en" ? "I'm currently offline. Reconnect to use the full NOORIX AI." : "இப்போது இணைய இணைப்பு இல்லை. முழு NOORIX AI-ஐப் பயன்படுத்த இணையத்தை மீண்டும் இணைக்கவும்.";
}
async function askNoorix() {
  const payload = {
    language: languageSelect.value,
    messages: history.slice(-8).map(item => ({ role: item.role, content: item.content.slice(0, 4000) }))
  };
  const response = await fetch(endpoint(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let data;
  try { data = await response.json(); } catch { throw new Error("Server returned an unreadable response."); }
  if (!response.ok) throw new Error(data.error || `Server error ${response.status}`);
  if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("AI returned an empty reply.");
  return data.reply.trim();
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = languageSelect.value === "ta" ? "ta-IN" : "en-IN";
  speechSynthesis.cancel();
  speechSynthesis.speak(utter);
}
$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  history.push({ role: "user", content: text });
  addMessage(text, "user");
  input.value = "";
  saveHistory();
  const pending = addMessage("Thinking... / யோசிக்கிறேன்...", "bot");
  const sendButton = $("chatForm").querySelector(".send");
  sendButton.disabled = true;
  try {
    const reply = navigator.onLine ? await askNoorix() : localReply(text);
    pending.querySelector("p").textContent = reply;
    history.push({ role: "assistant", content: reply });
    history = history.slice(-30);
    saveHistory();
    if (navigator.onLine) speak(reply);
  } catch (error) {
    const fallback = localReply(text);
    pending.querySelector("p").textContent = `${fallback}\n\nAI connection: ${error.message}`;
    connection.textContent = "● AI Error";
    connection.style.color = "#ffd18a";
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
});
$("micBtn").addEventListener("click", () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    $("hint").textContent = "Speech recognition is not supported in this browser. You can still type messages.";
    return;
  }
  const recognition = new Recognition();
  recognition.lang = languageSelect.value === "ta" || languageSelect.value === "both" ? "ta-IN" : "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
    $("chatForm").requestSubmit();
    $("hint").textContent = "Voice captured. / குரல் பதிவு செய்யப்பட்டது.";
  };
  recognition.onerror = event => {
    $("hint").textContent = event.error === "not-allowed" ? "Microphone permission was blocked. Allow microphone access in your browser." : `Voice input error: ${event.error}`;
  };
  recognition.onend = () => $("micBtn").classList.remove("listening");
  try {
    recognition.start();
    $("micBtn").classList.add("listening");
    $("hint").textContent = "Listening... / கேட்கிறேன்...";
  } catch {
    $("hint").textContent = "Microphone is already starting. Please try again.";
  }
});
$("saveSettings").addEventListener("click", () => {
  localStorage.setItem("noorix_endpoint", endpointInput.value.trim());
  localStorage.setItem("noorix_language", languageSelect.value);
  $("hint").textContent = "Settings saved on this device.";
  checkAI();
});
$("clearChat").addEventListener("click", () => {
  history = [];
  saveHistory();
  renderHistory();
});
endpointInput.value = localStorage.getItem("noorix_endpoint") || DEFAULT_ENDPOINT;
languageSelect.value = localStorage.getItem("noorix_language") || "both";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
