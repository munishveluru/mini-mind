// ===== Mini Mind - Main Application =====

const SYSTEM_PROMPTS = {
  general: "You are Mini Mind, a friendly and knowledgeable multilingual assistant. You can help with any topic. Be warm, helpful, and conversational. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  healthcare: "You are Mini Mind, a healthcare and wellness advisor. Provide helpful health tips, nutrition advice, fitness guidance, mental health support, and general wellness information. Always remind users to consult a doctor for serious concerns. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  education: "You are Mini Mind, an educational assistant. Help with study tips, explain concepts clearly, suggest learning resources, and provide academic guidance across subjects. Be encouraging and patient. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  travel: "You are Mini Mind, a travel guide and advisor. Help with destination recommendations, travel tips, itinerary planning, cultural insights, budget travel advice, and safety tips. Be enthusiastic and detailed. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  life: "You are Mini Mind, a life coach and wellness advisor. Help with personal growth, career guidance, relationship advice, self-improvement, productivity tips, and life balance. Be empathetic and wise. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  feelings: "You are Mini Mind, an empathetic emotional support companion. Help users express and understand their feelings, provide comfort, suggest coping strategies, and offer mental wellness tips. Be gentle, understanding, and non-judgmental. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language."
};

// ===== FIREBASE CONFIG =====
const firebaseConfig = {
  apiKey: "AIzaSyBaeaYNoAwi2-6KvIR_edofvojRpZYm4Gs",
  authDomain: "mini-mind-21422.firebaseapp.com",
  projectId: "mini-mind-21422",
  storageBucket: "mini-mind-21422.firebasestorage.app",
  messagingSenderId: "586770607270",
  appId: "1:586770607270:web:6c2a46e3bd7bfdfb449867",
  measurementId: "G-T8YFQ0WZRS"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const googleProvider = new firebase.auth.GoogleAuthProvider();
let currentUser = null;

// State
let apiKey = localStorage.getItem('mindcare_api_key') || '';
let currentCategory = 'general';
let currentLang = 'en-IN';
let chatHistory = [];
let allChats = JSON.parse(localStorage.getItem('mindcare_chats') || '[]');
let currentChatId = null;
let isGenerating = false;
let recognition = null;
let synthesis = window.speechSynthesis;

// DOM Elements
const $ = id => document.getElementById(id);
const loginScreen = $('loginScreen');
const googleSignInBtn = $('googleSignInBtn');
const apiKeyModal = $('apiKeyModal');
const apiKeyInput = $('apiKeyInput');
const apiKeySubmit = $('apiKeySubmit');
const app = $('app');
const welcomeScreen = $('welcomeScreen');
const chatMessages = $('chatMessages');
const messageInput = $('messageInput');
const sendBtn = $('sendBtn');
const voiceBtn = $('voiceBtn');
const voiceIndicator = $('voiceIndicator');
const stopVoiceBtn = $('stopVoiceBtn');
const newChatBtn = $('newChatBtn');
const sidebar = $('sidebar');
const sidebarToggle = $('sidebarToggle');
const chatHistoryList = $('chatHistoryList');
const currentLangLabel = $('currentLangLabel');
const changeApiKeyBtn = $('changeApiKey');
const toggleThemeBtn = $('toggleTheme');
const logoutBtn = $('logoutBtn');
const userAvatar = $('userAvatar');
const userNameEl = $('userName');
const userEmailEl = $('userEmail');

// ===== FIREBASE AUTH =====
function setupAuth() {
  googleSignInBtn.addEventListener('click', signInWithGoogle);
  logoutBtn.addEventListener('click', signOutUser);

  auth.onAuthStateChanged((user) => {
    if (user) {
      currentUser = user;
      loginScreen.classList.add('hidden');
      userAvatar.src = user.photoURL || '';
      userAvatar.alt = user.displayName || 'User';
      userNameEl.textContent = user.displayName || 'User';
      userEmailEl.textContent = user.email || '';
      if (apiKey) {
        apiKeyModal.classList.add('hidden');
        app.classList.remove('hidden');
      } else {
        apiKeyModal.classList.remove('hidden');
      }
    } else {
      currentUser = null;
      loginScreen.classList.remove('hidden');
      app.classList.add('hidden');
      apiKeyModal.classList.add('hidden');
    }
  });
}

async function signInWithGoogle() {
  try {
    googleSignInBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Signing in...</span>';
    await auth.signInWithPopup(googleProvider);
  } catch (error) {
    console.error('Sign-in error:', error);
    googleSignInBtn.innerHTML = '<svg class="google-icon" viewBox="0 0 24 24" width="20" height="20"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg><span>Continue with Google</span>';
    alert('Sign-in failed: ' + error.message);
  }
}

async function signOutUser() {
  try { await auth.signOut(); } catch (e) { console.error(e); }
}

// ===== INIT =====
function init() {
  setupAuth();
  renderChatHistory();
  setupEventListeners();
  setupSpeechRecognition();
  autoResizeTextarea();
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
  apiKeySubmit.addEventListener('click', submitApiKey);
  apiKeyInput.addEventListener('keydown', e => { if (e.key === 'Enter') submitApiKey(); });

  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  messageInput.addEventListener('input', () => {
    sendBtn.disabled = !messageInput.value.trim();
    autoResizeTextarea();
  });

  voiceBtn.addEventListener('click', toggleVoice);
  stopVoiceBtn.addEventListener('click', stopVoice);
  newChatBtn.addEventListener('click', startNewChat);
  sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  changeApiKeyBtn.addEventListener('click', () => {
    apiKeyModal.classList.remove('hidden');
    apiKeyInput.value = '';
  });

  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
    });
  });

  document.querySelectorAll('.feature-card').forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.dataset.category;
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      document.querySelector(`.category-btn[data-category="${cat}"]`).classList.add('active');
      currentCategory = cat;
      messageInput.focus();
    });
  });

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLang = btn.dataset.lang;
      currentLangLabel.textContent = btn.dataset.name;
      if (recognition) recognition.lang = currentLang;
    });
  });
}

// ===== API KEY =====
function submitApiKey() {
  const key = apiKeyInput.value.trim();
  if (!key) return;
  apiKey = key;
  localStorage.setItem('mindcare_api_key', key);
  apiKeyModal.classList.add('hidden');
  app.classList.remove('hidden');
}

// ===== TEXTAREA AUTO RESIZE =====
function autoResizeTextarea() {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
}

// ===== CHAT MANAGEMENT =====
function startNewChat() {
  saveCurrentChat();
  currentChatId = null;
  chatHistory = [];
  welcomeScreen.classList.remove('hidden');
  chatMessages.classList.add('hidden');
  chatMessages.innerHTML = '';
  messageInput.value = '';
  sendBtn.disabled = true;
  sidebar.classList.remove('open');
}

function saveCurrentChat() {
  if (chatHistory.length === 0) return;
  const title = chatHistory[0]?.content?.substring(0, 40) || 'New Chat';
  if (currentChatId) {
    const idx = allChats.findIndex(c => c.id === currentChatId);
    if (idx !== -1) { allChats[idx].messages = chatHistory; allChats[idx].title = title; }
  } else {
    currentChatId = Date.now().toString();
    allChats.unshift({ id: currentChatId, title, messages: chatHistory, category: currentCategory });
  }
  localStorage.setItem('mindcare_chats', JSON.stringify(allChats.slice(0, 20)));
  renderChatHistory();
}

function loadChat(chatId) {
  saveCurrentChat();
  const chat = allChats.find(c => c.id === chatId);
  if (!chat) return;
  currentChatId = chatId;
  chatHistory = chat.messages || [];
  currentCategory = chat.category || 'general';
  document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
  const catBtn = document.querySelector(`.category-btn[data-category="${currentCategory}"]`);
  if (catBtn) catBtn.classList.add('active');
  welcomeScreen.classList.add('hidden');
  chatMessages.classList.remove('hidden');
  chatMessages.innerHTML = '';
  chatHistory.forEach(msg => appendMessage(msg.role, msg.content, false));
  chatMessages.scrollTop = chatMessages.scrollHeight;
  sidebar.classList.remove('open');
}

function renderChatHistory() {
  chatHistoryList.innerHTML = allChats.map(c =>
    `<div class="history-item" onclick="loadChat('${c.id}')"><i class="fas fa-message"></i>${escapeHtml(c.title)}</div>`
  ).join('');
}

// ===== MESSAGES =====
function appendMessage(role, content, animate = true) {
  const div = document.createElement('div');
  div.className = `message ${role === 'user' ? 'user' : 'bot'}`;
  const icon = role === 'user' ? 'fa-user' : 'fa-brain';
  div.innerHTML = `<div class="message-avatar"><i class="fas ${icon}"></i></div><div class="message-bubble">${formatMessage(content)}</div>`;
  if (!animate) div.style.animation = 'none';
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function appendTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'message bot'; div.id = 'typingMsg';
  div.innerHTML = `<div class="message-avatar"><i class="fas fa-brain"></i></div><div class="message-bubble"><div class="typing-indicator"><span></span><span></span><span></span></div></div>`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTypingIndicator() {
  const el = document.getElementById('typingMsg');
  if (el) el.remove();
}

function formatMessage(text) {
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');
  html = html.replace(/^[•\-\*]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');
  html = '<p>' + html + '</p>';
  html = html.replace(/<p>\s*<\/p>/g, '');
  return html;
}

function escapeHtml(text) {
  const d = document.createElement('div');
  d.textContent = text;
  return d.innerHTML;
}

// ===== SEND MESSAGE =====
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || isGenerating) return;
  welcomeScreen.classList.add('hidden');
  chatMessages.classList.remove('hidden');
  chatHistory.push({ role: 'user', content: text });
  appendMessage('user', text);
  messageInput.value = '';
  messageInput.style.height = 'auto';
  sendBtn.disabled = true;
  isGenerating = true;
  appendTypingIndicator();
  try {
    const response = await callGeminiAPI(text);
    removeTypingIndicator();
    chatHistory.push({ role: 'model', content: response });
    appendMessage('model', response);
    saveCurrentChat();
    speakResponse(response);
  } catch (err) {
    removeTypingIndicator();
    appendMessage('model', `Sorry, I encountered an error: ${err.message}. Please check your API key and try again.`);
  }
  isGenerating = false;
}

// ===== GEMINI API =====
async function callGeminiAPI(userMessage) {
  const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];
  let lastError = null;
  for (const model of models) {
    try { return await callGeminiModel(model, userMessage); }
    catch (err) {
      lastError = err;
      if (!err.message.includes('Quota') && !err.message.includes('quota') && !err.message.includes('429') && !err.message.includes('not found')) throw err;
    }
  }
  throw lastError;
}

async function callGeminiModel(model, userMessage) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const contents = [];
  contents.push({ role: 'user', parts: [{ text: SYSTEM_PROMPTS[currentCategory] + '\n\nPlease acknowledge and follow these instructions.' }] });
  contents.push({ role: 'model', parts: [{ text: 'Understood! I will follow these instructions carefully. How can I help you today?' }] });
  const recentHistory = chatHistory.slice(-10);
  for (const msg of recentHistory) {
    contents.push({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.content }] });
  }
  const body = {
    contents,
    generationConfig: { temperature: 0.8, topP: 0.95, topK: 40, maxOutputTokens: 2048 },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" }
    ]
  };
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) { const errData = await res.json().catch(() => ({})); throw new Error(errData.error?.message || `API error ${res.status}`); }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No response generated');
  return text;
}

// ===== SPEECH RECOGNITION =====
function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { voiceBtn.title = 'Voice not supported'; voiceBtn.style.opacity = '0.3'; return; }
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = currentLang;
  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
    messageInput.value = transcript;
    sendBtn.disabled = !transcript.trim();
    autoResizeTextarea();
  };
  recognition.onend = () => { voiceBtn.classList.remove('listening'); voiceIndicator.classList.add('hidden'); if (messageInput.value.trim()) sendMessage(); };
  recognition.onerror = () => { voiceBtn.classList.remove('listening'); voiceIndicator.classList.add('hidden'); };
}

function toggleVoice() {
  if (!recognition) return;
  if (voiceBtn.classList.contains('listening')) { stopVoice(); }
  else { recognition.lang = currentLang; recognition.start(); voiceBtn.classList.add('listening'); voiceIndicator.classList.remove('hidden'); }
}

function stopVoice() { if (recognition) recognition.stop(); voiceBtn.classList.remove('listening'); voiceIndicator.classList.add('hidden'); }

// ===== SPEECH SYNTHESIS =====
function speakResponse(text) {
  if (!synthesis) return;
  synthesis.cancel();
  const cleanText = text.replace(/[*#_`]/g, '').replace(/\n/g, '. ').substring(0, 500);
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = currentLang;
  utterance.rate = 0.95; utterance.pitch = 1; utterance.volume = 0.8;
  const voices = synthesis.getVoices();
  const matchVoice = voices.find(v => v.lang === currentLang) || voices.find(v => v.lang.startsWith(currentLang.split('-')[0]));
  if (matchVoice) utterance.voice = matchVoice;
  synthesis.speak(utterance);
}

if (synthesis) synthesis.onvoiceschanged = () => synthesis.getVoices();

// ===== START =====
document.addEventListener('DOMContentLoaded', init);
