// ===== MindCare AI - Main Application =====

const SYSTEM_PROMPTS = {
  general: "You are Mini Mind, a friendly and knowledgeable multilingual assistant. You can help with any topic. Be warm, helpful, and conversational. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  healthcare: "You are Mini Mind, a healthcare and wellness advisor. Provide helpful health tips, nutrition advice, fitness guidance, mental health support, and general wellness information. Always remind users to consult a doctor for serious concerns. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  education: "You are Mini Mind, an educational assistant. Help with study tips, explain concepts clearly, suggest learning resources, and provide academic guidance across subjects. Be encouraging and patient. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  travel: "You are Mini Mind, a travel guide and advisor. Help with destination recommendations, travel tips, itinerary planning, cultural insights, budget travel advice, and safety tips. Be enthusiastic and detailed. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  life: "You are Mini Mind, a life coach and wellness advisor. Help with personal growth, career guidance, relationship advice, self-improvement, productivity tips, and life balance. Be empathetic and wise. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language.",
  feelings: "You are Mini Mind, an empathetic emotional support companion. Help users express and understand their feelings, provide comfort, suggest coping strategies, and offer mental wellness tips. Be gentle, understanding, and non-judgmental. If the user writes in Telugu, Hindi, Tamil, or Kannada, reply in that same language."
};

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

// ===== INIT =====
function init() {
  if (apiKey) {
    apiKeyModal.classList.add('hidden');
    app.classList.remove('hidden');
  }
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

  // Categories
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
    });
  });

  // Feature cards
  document.querySelectorAll('.feature-card').forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.dataset.category;
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
      document.querySelector(`.category-btn[data-category="${cat}"]`).classList.add('active');
      currentCategory = cat;
      messageInput.focus();
    });
  });

  // Language buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentLang = btn.dataset.lang;
      currentLangLabel.textContent = btn.dataset.name;
      if (recognition) {
        recognition.lang = currentLang;
      }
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
    if (idx !== -1) {
      allChats[idx].messages = chatHistory;
      allChats[idx].title = title;
    }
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
  // Update category button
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
  div.innerHTML = `
    <div class="message-avatar"><i class="fas ${icon}"></i></div>
    <div class="message-bubble">${formatMessage(content)}</div>
  `;
  if (!animate) div.style.animation = 'none';
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function appendTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'message bot';
  div.id = 'typingMsg';
  div.innerHTML = `
    <div class="message-avatar"><i class="fas fa-brain"></i></div>
    <div class="message-bubble">
      <div class="typing-indicator"><span></span><span></span><span></span></div>
    </div>
  `;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTypingIndicator() {
  const el = document.getElementById('typingMsg');
  if (el) el.remove();
}

function formatMessage(text) {
  // Basic markdown-like formatting
  let html = escapeHtml(text);
  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Code blocks
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  // Inline code
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');
  // Bullet lists
  html = html.replace(/^[•\-\*]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  // Numbered lists
  html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');
  // Paragraphs
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');
  html = '<p>' + html + '</p>';
  // Clean up empty paragraphs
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

  // Show chat area
  welcomeScreen.classList.add('hidden');
  chatMessages.classList.remove('hidden');

  // Add user message
  chatHistory.push({ role: 'user', content: text });
  appendMessage('user', text);
  messageInput.value = '';
  messageInput.style.height = 'auto';
  sendBtn.disabled = true;

  // Generate response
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
    const errMsg = `Sorry, I encountered an error: ${err.message}. Please check your API key and try again.`;
    appendMessage('model', errMsg);
  }
  isGenerating = false;
}

// ===== GEMINI API =====
async function callGeminiAPI(userMessage) {
  const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];
  let lastError = null;
  for (const model of models) {
    try {
      return await callGeminiModel(model, userMessage);
    } catch (err) {
      lastError = err;
      if (!err.message.includes('Quota') && !err.message.includes('quota') && !err.message.includes('429') && !err.message.includes('not found')) throw err;
    }
  }
  throw lastError;
}

async function callGeminiModel(model, userMessage) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents = [];

  // Add system prompt as first turn
  contents.push({
    role: 'user',
    parts: [{ text: SYSTEM_PROMPTS[currentCategory] + '\n\nPlease acknowledge and follow these instructions.' }]
  });
  contents.push({
    role: 'model',
    parts: [{ text: 'Understood! I will follow these instructions carefully. How can I help you today?' }]
  });

  // Add conversation history (last 10 turns)
  const recentHistory = chatHistory.slice(-10);
  for (const msg of recentHistory) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    });
  }

  const body = {
    contents: contents,
    generationConfig: {
      temperature: 0.8,
      topP: 0.95,
      topK: 40,
      maxOutputTokens: 2048,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" }
    ]
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('No response generated');
  return text;
}

// ===== SPEECH RECOGNITION =====
function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    voiceBtn.title = 'Voice not supported in this browser';
    voiceBtn.style.opacity = '0.3';
    return;
  }
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = currentLang;

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    messageInput.value = transcript;
    sendBtn.disabled = !transcript.trim();
    autoResizeTextarea();
  };

  recognition.onend = () => {
    voiceBtn.classList.remove('listening');
    voiceIndicator.classList.add('hidden');
    if (messageInput.value.trim()) {
      sendMessage();
    }
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    voiceBtn.classList.remove('listening');
    voiceIndicator.classList.add('hidden');
  };
}

function toggleVoice() {
  if (!recognition) return;
  if (voiceBtn.classList.contains('listening')) {
    stopVoice();
  } else {
    recognition.lang = currentLang;
    recognition.start();
    voiceBtn.classList.add('listening');
    voiceIndicator.classList.remove('hidden');
  }
}

function stopVoice() {
  if (recognition) recognition.stop();
  voiceBtn.classList.remove('listening');
  voiceIndicator.classList.add('hidden');
}

// ===== SPEECH SYNTHESIS =====
function speakResponse(text) {
  if (!synthesis) return;
  synthesis.cancel();
  // Clean text for speech
  const cleanText = text.replace(/[*#_`]/g, '').replace(/\n/g, '. ').substring(0, 500);
  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Map language
  const langMap = {
    'en-IN': 'en-IN', 'te-IN': 'te-IN', 'hi-IN': 'hi-IN',
    'ta-IN': 'ta-IN', 'kn-IN': 'kn-IN'
  };
  utterance.lang = langMap[currentLang] || 'en-IN';
  utterance.rate = 0.95;
  utterance.pitch = 1;
  utterance.volume = 0.8;

  // Try to find a matching voice
  const voices = synthesis.getVoices();
  const matchVoice = voices.find(v => v.lang === utterance.lang) || voices.find(v => v.lang.startsWith(currentLang.split('-')[0]));
  if (matchVoice) utterance.voice = matchVoice;

  synthesis.speak(utterance);
}

// Load voices
if (synthesis) {
  synthesis.onvoiceschanged = () => synthesis.getVoices();
}

// ===== START =====
document.addEventListener('DOMContentLoaded', init);
