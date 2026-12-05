const $ = id => document.getElementById(id);
const messages = $('messages');
const input = $('messageInput');
const endpointInput = $('apiEndpoint');
const languageSelect = $('language');
const DEFAULT_API_ENDPOINT = 'https://noorix-ai-api.mohammadabdulla10042010.workers.dev';
let chatHistory = [];
let liveRecognition = null;
let liveActive = false;
let muted = false;
let liveBusy = false;

function addMessage(text, who) {
  const el = document.createElement('article');
  el.className = `bubble ${who}`;
  const label = document.createElement('small');
  label.textContent = who === 'bot' ? 'NOORIX' : 'YOU';
  const p = document.createElement('p');
  p.textContent = text;
  el.append(label, p);
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}
function updateConnection() {
  $('connection').textContent = navigator.onLine ? '● Online' : '● Offline';
  $('connection').style.color = navigator.onLine ? '#8de5bd' : '#ffbd80';
}
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

async function askNoorix(text) {
  const endpoint = endpointInput.value.trim() || DEFAULT_API_ENDPOINT;
  if (!navigator.onLine) return 'You are offline. Please check your internet connection.';
  chatHistory.push({ role: 'user', content: text });
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chatHistory.slice(-10), language: languageSelect.value })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || data.message || `HTTP ${response.status}`);
    if (typeof data.reply !== 'string') throw new Error('Invalid server response');
    chatHistory.push({ role: 'assistant', content: data.reply });
    chatHistory = chatHistory.slice(-10);
    return data.reply;
  } catch (error) {
    chatHistory.pop();
    return `Server error: ${error.message}`;
  }
}
function speak(text) {
  if (!('speechSynthesis' in window) || muted) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languageSelect.value === 'ta' ? 'ta-IN' : 'en-IN';
  utterance.onstart = () => $('liveStatus').textContent = 'NOORIX is speaking';
  utterance.onend = () => { if (liveActive && !muted) $('liveStatus').textContent = 'Listening...'; };
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}
$('chatForm').addEventListener('submit', async event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage(text, 'user');
  input.value = '';
  const waiting = addMessage('Thinking...', 'bot');
  const reply = await askNoorix(text);
  waiting.querySelector('p').textContent = reply;
  speak(reply);
});
function createRecognition() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = languageSelect.value === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.onresult = async event => {
    const result = event.results[event.results.length - 1];
    if (!result.isFinal || liveBusy) return;
    const transcript = result[0].transcript.trim();
    if (!transcript) return;
    $('liveCaption').textContent = transcript;
    liveBusy = true;
    $('liveStatus').textContent = 'Thinking...';
    const reply = await askNoorix(transcript);
    addMessage(transcript, 'user');
    addMessage(reply, 'bot');
    $('liveCaption').textContent = reply;
    if (!muted) speak(reply);
    liveBusy = false;
  };
  recognition.onerror = event => {
    if (event.error !== 'no-speech' && event.error !== 'aborted') $('liveStatus').textContent = 'Mic permission needed';
  };
  recognition.onend = () => {
    if (liveActive && !muted) {
      try { recognition.start(); } catch (_) {}
    }
  };
  return recognition;
}
function openLive() {
  closeDrawer();
  $('welcome').hidden = true;
  $('chat').hidden = true;
  $('settingsPanel').hidden = true;
  $('livePage').hidden = false;
  liveActive = true;
  muted = false;
  $('muteBtn').querySelector('span').textContent = 'Ⅱ';
  $('muteBtn').querySelector('small').textContent = 'Mute';
  $('liveStatus').textContent = 'Starting microphone...';
  liveRecognition = createRecognition();
  if (!liveRecognition) {
    $('liveStatus').textContent = 'Voice input not supported';
    $('liveCaption').textContent = 'Try Chrome or use chat typing.';
    return;
  }
  try { liveRecognition.start(); $('liveStatus').textContent = 'Listening...'; }
  catch (_) { $('liveStatus').textContent = 'Allow microphone access'; }
}
function closeLive() {
  liveActive = false;
  if (liveRecognition) { try { liveRecognition.onend = null; liveRecognition.stop(); } catch (_) {} }
  liveRecognition = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('livePage').hidden = true;
  $('welcome').hidden = false;
  $('chat').hidden = false;
  $('chat').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('muteBtn').addEventListener('click', () => {
  muted = !muted;
  if (muted) {
    if (liveRecognition) { try { liveRecognition.stop(); } catch (_) {} }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    $('muteBtn').querySelector('span').textContent = '▶';
    $('muteBtn').querySelector('small').textContent = 'Unmute';
    $('liveStatus').textContent = 'Microphone muted';
  } else {
    $('muteBtn').querySelector('span').textContent = 'Ⅱ';
    $('muteBtn').querySelector('small').textContent = 'Mute';
    if (liveRecognition) { try { liveRecognition.start(); } catch (_) {} }
    $('liveStatus').textContent = 'Listening...';
  }
});
$('endCallBtn').addEventListener('click', closeLive);
$('backFromLive').addEventListener('click', closeLive);
$('liveShortcut').addEventListener('click', openLive);

function closeDrawer() {
  $('drawer').classList.remove('open');
  $('drawerBackdrop').classList.remove('open');
}
function openDrawer() {
  $('drawer').classList.add('open');
  $('drawerBackdrop').classList.add('open');
}
$('menuBtn').addEventListener('click', openDrawer);
$('drawerBackdrop').addEventListener('click', closeDrawer);
document.querySelectorAll('[data-go]').forEach(button => button.addEventListener('click', () => {
  const destination = button.dataset.go;
  if (destination === 'live') openLive();
  else { closeDrawer(); $('livePage').hidden = true; $('settingsPanel').hidden = true; $('welcome').hidden = false; $('chat').hidden = false; $('chat').scrollIntoView({ behavior: 'smooth' }); input.focus(); }
}));
function openSettings() {
  closeDrawer();
  $('welcome').hidden = true;
  $('chat').hidden = true;
  $('livePage').hidden = true;
  $('settingsPanel').hidden = false;
  $('settingsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function closeSettings() {
  $('settingsPanel').hidden = true;
  $('welcome').hidden = false;
  $('chat').hidden = false;
  $('chat').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('settingsBtn').addEventListener('click', openSettings);
$('drawerSettings').addEventListener('click', openSettings);
$('closeSettings').addEventListener('click', closeSettings);
$('brandHome').addEventListener('click', () => { $('settingsPanel').hidden = true; $('livePage').hidden = true; $('welcome').hidden = false; $('chat').hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('newChatBtn').addEventListener('click', () => { messages.innerHTML = ''; chatHistory = []; addMessage('Hello! Vanakkam! I am NOORIX. How can I help?', 'bot'); });
$('clearChatBtn').addEventListener('click', () => { messages.innerHTML = ''; chatHistory = []; addMessage('Chat cleared. What would you like to talk about?', 'bot'); });
$('historyBtn').addEventListener('click', () => { closeDrawer(); $('hint').textContent = 'Chat history is not saved in this version.'; $('chat').scrollIntoView({ behavior: 'smooth' }); });
$('micBtn').addEventListener('click', () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { $('hint').textContent = 'Speech recognition is not supported in this browser.'; return; }
  const recognition = new Recognition();
  recognition.lang = languageSelect.value === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.onresult = event => { input.value = event.results[0][0].transcript; $('chatForm').requestSubmit(); };
  recognition.onerror = () => $('hint').textContent = 'Microphone error. Check browser permission.';
  recognition.start();
});
$('saveSettings').addEventListener('click', () => {
  localStorage.setItem('noorix_endpoint', endpointInput.value.trim());
  localStorage.setItem('noorix_language', languageSelect.value);
  $('hint').textContent = 'Settings saved on this device.';
  $('saveSettings').textContent = '✓　Saved';
});
endpointInput.value = localStorage.getItem('noorix_endpoint') || DEFAULT_API_ENDPOINT;
languageSelect.value = localStorage.getItem('noorix_language') || 'both';

// Horizontal swipe: chat to live voice and live voice back to chat.
let touchStartX = 0, touchStartY = 0;
document.addEventListener('touchstart', event => { const t = event.changedTouches[0]; touchStartX = t.clientX; touchStartY = t.clientY; }, { passive: true });
document.addEventListener('touchend', event => {
  const t = event.changedTouches[0];
  const dx = t.clientX - touchStartX, dy = t.clientY - touchStartY;
  if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
  if (!$('settingsPanel').hidden) return;
  if (!$('livePage').hidden && dx > 0) closeLive();
  else if (!$('livePage').hidden === false && dx < 0 && !$('chat').hidden) openLive();
}, { passive: true });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
