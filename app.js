const $ = id => document.getElementById(id);
const messages = $("messages");
const input = $("messageInput");
const endpointInput = $("apiEndpoint");
const languageSelect = $("language");
const connection = $("connection");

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
}
function updateConnection() {
  connection.textContent = navigator.onLine ? "● Online" : "● Offline";
  connection.style.color = navigator.onLine ? "#a9d8c1" : "#ffd18a";
}
window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);
updateConnection();

function localReply(raw) {
  const s = raw.toLowerCase().trim();
  const lang = languageSelect.value;
  if (/^(hi|hello|hey|வணக்கம்|ஹாய்)/.test(s))
    return lang === "en" ? "Hello! How can I help you?" : lang === "ta" ? "வணக்கம்! நான் NOORIX. என்ன உதவி வேண்டும்?" : "வணக்கம்! Hello! I'm NOORIX. என்ன செய்ய உதவ வேண்டும்?";
  if (s.includes("time") || s.includes("நேரம்")) {
    const t = new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    return lang === "en" ? `The time is ${t}.` : `இப்போது நேரம் ${t}.`;
  }
  if (s.includes("date") || s.includes("தேதி")) {
    const d = new Date().toLocaleDateString();
    return lang === "en" ? `Today's date is ${d}.` : `இன்றைய தேதி ${d}.`;
  }
  if (s.includes("open") || s.includes("திற")) {
    return "I can't open other apps in this web starter yet. Native Android integration will be added in a later phase. / மற்ற apps திறக்க native Android integration அடுத்த கட்டத்தில் சேர்க்கப்படும்.";
  }
  return "I can handle basic offline replies for now. Connect a secure AI server in Assistant settings for full hybrid AI. / இப்போது அடிப்படை offline பதில்கள் மட்டுமே. முழு AI வசதிக்கு பாதுகாப்பான server endpoint இணைக்கவும்.";
}
async function askNoorix(text) {
  const endpoint = endpointInput.value.trim();
  if (endpoint && navigator.onLine) {
    try {
      const response = await fetch(endpoint, {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message:text, language:languageSelect.value})
      });
      if (!response.ok) throw new Error("Server returned " + response.status);
      const data = await response.json();
      if (typeof data.reply !== "string") throw new Error("Expected JSON with a reply field");
      return data.reply;
    } catch (e) {
      return localReply(text) + `\n\n(Server unavailable: ${e.message})`;
    }
  }
  return localReply(text);
}
$("chatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage(text,"user");
  input.value = "";
  const wait = "Thinking... / யோசிக்கிறேன்...";
  addMessage(wait,"bot");
  const last = messages.lastElementChild;
  const reply = await askNoorix(text);
  last.querySelector("p").textContent = reply;
  speak(reply);
});
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = languageSelect.value === "ta" ? "ta-IN" : "en-IN";
  speechSynthesis.cancel();
  speechSynthesis.speak(utter);
}
$("micBtn").addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    $("hint").textContent = "Speech recognition isn't supported in this browser. Use typing or try a supported browser.";
    return;
  }
  const rec = new SR();
  rec.lang = languageSelect.value === "ta" ? "ta-IN" : "en-IN";
  rec.interimResults = false;
  rec.onresult = e => { input.value = e.results[0][0].transcript; $("chatForm").requestSubmit(); };
  rec.onerror = () => $("hint").textContent = "Mic error. Check browser microphone permission.";
  rec.start();
  $("hint").textContent = "Listening... / கேட்கிறேன்...";
});
$("saveSettings").addEventListener("click", () => {
  localStorage.setItem("noorix_endpoint", endpointInput.value.trim());
  localStorage.setItem("noorix_language", languageSelect.value);
  $("hint").textContent = "Settings saved on this device.";
});
endpointInput.value = localStorage.getItem("noorix_endpoint") || "";
languageSelect.value = localStorage.getItem("noorix_language") || "both";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  }
