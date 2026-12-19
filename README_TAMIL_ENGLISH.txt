NOORIX STARTER — FIRST BUILD

What this is:
- An installable Progressive Web App (PWA) starter.
- Tamil + English interface preference.
- Basic offline replies (greeting, time, date).
- Voice input where the browser supports SpeechRecognition.
- Spoken replies where browser speech synthesis is available.
- Optional secure AI backend endpoint setting.

IMPORTANT LIMITATIONS:
- This starter is NOT yet a full Android app.
- It cannot silently control other apps or phone settings.
- Browser voice recognition may need internet and microphone permission.
- Background operation is not implemented. Android restricts background microphone and app control.
- Never paste an AI API key into index.html or app.js. Use a secure backend.

HOW TO TEST:
1. Upload the contents of this folder to a static HTTPS host (for example, your existing GitHub Pages site).
2. Open the HTTPS website in Chrome on Android.
3. Use Chrome menu > Add to Home screen / Install app.
4. Open NOORIX from the home screen.
5. Test typing, language setting, time/date, and microphone permission.

AI BACKEND CONTRACT:
Configure the endpoint in Assistant settings. It must accept:
POST JSON: {"message":"Hello","language":"both"}
and return JSON: {"reply":"Hello from NOORIX"}

NEXT DEVELOPMENT PHASE:
1. Connect a secure AI backend.
2. Build native Android companion using Kotlin.
3. Add explicit permission-based app launching and supported automation.
4. Add carefully limited background service and user-visible controls.

Project: NOORIX
Selected mode: Hybrid AI
Selected languages: Tamil + English
