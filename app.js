
const $ = id => document.getElementById(id);

const messages = $("messages");
const input = $("messageInput");
const endpointInput = $("apiEndpoint");
const languageSelect = $("language");
const connection = $("connection");

const DEFAULT_API_ENDPOINT =
  "https://noorix-ai-api.mohammadabdulla10042010.workers.dev";

let chatHistory = [];

function addMessage(text, who) {
  const el = document.createElement("article");
  el.className = `bubble ${who}`;

  const label = document.createElement("small");
  label.textContent = who === "bot" ? "NOORIX" : "YOU";

  const p = document.createElement("p");
  p.textContent = text;

  el.append(label, p);
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

function updateConnection() {
  connection.textContent = navigator.onLine ? "● Online" : "● Offline";
}

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);
updateConnection();

function localReply(text) {
  return "NOORIX AI server is unavailable. Please check the connection.";
}

async function askNoorix(text) {
  const endpoint =
    endpointInput.value.trim() || DEFAULT_API_ENDPOINT;

  if (!navigator.onLine) return localReply(text);

  chatHistory.push({ role: "user", content: text });

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: chatHistory.slice(-10),
        language: languageSelect.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || `HTTP ${response.status}`);
    }

    if (typeof data.reply !== "string") {
      throw new Error("Invalid server response");
    }

    chatHistory.push({
      role: "assistant",
      content: data.reply
    });

    chatHistory = chatHistory.slice(-10);
    return data.reply;

  } catch (error) {
    chatHistory.pop();
    return `Server error: ${error.message}`;
  }
}

$("chatForm").addEventListener("submit", async event => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  addMessage(text, "user");
  input.value = "";

  const waiting = addMessage("Thinking...", "bot");
  const reply = await askNoorix(text);

  waiting.querySelector("p").textContent = reply;
  speak(reply);
});

function speak(text) {
  if (!("speechSynthesis" in window)) return;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang =
    languageSelect.value === "ta" ? "ta-IN" : "en-IN";

  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

$("micBtn").addEventListener("click", () => {
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!Recognition) {
    $("hint").textContent = "Speech recognition is not supported.";
    return;
  }

  const recognition = new Recognition();
  recognition.lang =
    languageSelect.value === "ta" ? "ta-IN" : "en-IN";

  recognition.onresult = event => {
    input.value = event.results[0][0].transcript;
    $("chatForm").requestSubmit();
  };

  recognition.onerror = () => {
    $("hint").textContent = "Microphone error. Check permission.";
  };

  recognition.start();
});

$("saveSettings").addEventListener("click", () => {
  localStorage.setItem(
    "noorix_endpoint",
    endpointInput.value.trim()
  );

  localStorage.setItem(
    "noorix_language",
    languageSelect.value
  );

  $("hint").textContent = "Settings saved.";
});

endpointInput.value =
  localStorage.getItem("noorix_endpoint") ||
  DEFAULT_API_ENDPOINT;

languageSelect.value =
  localStorage.getItem("noorix_language") || "both";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
