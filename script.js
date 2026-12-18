const STORAGE_KEY = "allai_chats_v1";

const menuBtn = document.getElementById("menuBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");

const newChatBtn = document.getElementById("newChatBtn");
const sidebarNewChat = document.getElementById("sidebarNewChat");
const welcomeScreen = document.getElementById("welcomeScreen");
const messagesEl = document.getElementById("messages");
const chatContainer = document.getElementById("chatContainer");
const historyListEl = document.getElementById("historyList");

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const modeBadge = document.getElementById("modeBadge");
const navItems = document.querySelectorAll(".nav-item");
const quickCards = document.querySelectorAll(".quick-card");

let currentMode = "Sohbet";
let chats = loadChats();
let activeChatId = chats[0]?.id || createChatObject().id;

function loadChats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveChats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // Depolama kotası aşılırsa sessizce geç
  }
}

function createChatObject() {
  const chat = {
    id: "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    title: "Yeni Sohbet",
    mode: currentMode,
    messages: []
  };
  chats.unshift(chat);
  saveChats();
  return chat;
}

function getActiveChat() {
  let chat = chats.find((c) => c.id === activeChatId);
  if (!chat) {
    chat = chats[0] || createChatObject();
    activeChatId = chat.id;
  }
  return chat;
}

function openSidebar() {
  renderHistory();
  sidebar.classList.add("open");
  overlay.classList.add("show");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

menuBtn.addEventListener("click", openSidebar);
closeSidebarBtn.addEventListener("click", closeSidebar);
overlay.addEventListener("click", closeSidebar);

function syncModeUI(mode) {
  currentMode = mode;
  modeBadge.textContent = mode;
  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.mode === mode);
  });
}

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    syncModeUI(btn.dataset.mode);
    const active = getActiveChat();
    active.mode = currentMode;
    saveChats();
    closeSidebar();
  });
});

function startNewChat() {
  const chat = createChatObject();
  activeChatId = chat.id;
  syncModeUI("Sohbet");
  renderMessages();
  renderHistory();
  closeSidebar();
}

newChatBtn.addEventListener("click", startNewChat);
sidebarNewChat.addEventListener("click", startNewChat);

function deleteChat(chatId) {
  chats = chats.filter((c) => c.id !== chatId);
  if (chats.length === 0) {
    const fresh = createChatObject();
    activeChatId = fresh.id;
  } else if (activeChatId === chatId) {
    activeChatId = chats[0].id;
  }
  saveChats();
  const current = getActiveChat();
  syncModeUI(current.mode || "Sohbet");
  renderMessages();
  renderHistory();
}

function renderHistory() {
  historyListEl.innerHTML = "";
  const nonEmptyChats = chats.filter((c) => c.messages.length > 0 || c.id === activeChatId);

  nonEmptyChats.forEach((chat) => {
    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:6px;margin-bottom:6px;";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.textContent = chat.title;
    openBtn.style.cssText =
      `flex:1;text-align:left;padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.06);` +
      `background:${chat.id === activeChatId ? "rgba(139,92,246,0.22)" : "rgba(255,255,255,0.03)"};` +
      `color:#f3f4f8;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;`;

    openBtn.addEventListener("click", () => {
      activeChatId = chat.id;
      syncModeUI(chat.mode || "Sohbet");
      renderMessages();
      renderHistory();
      closeSidebar();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "×";
    delBtn.setAttribute("aria-label", "Sohbeti Sil");
    delBtn.style.cssText =
      "width:30px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);" +
      "background:rgba(255,255,255,0.04);color:#fca5a5;font-size:16px;cursor:pointer;";

    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteChat(chat.id);
    });

    row.appendChild(openBtn);
    row.appendChild(delBtn);
    historyListEl.appendChild(row);
  });
}

function renderMessages() {
  const chat = getActiveChat();
  messagesEl.innerHTML = "";

  if (!chat.messages.length) {
    welcomeScreen.style.display = "block";
    return;
  }

  welcomeScreen.style.display = "none";
  chat.messages.forEach((m) => {
    const div = document.createElement("div");
    div.className = `msg ${m.role}`;
    div.textContent = m.text;
    messagesEl.appendChild(div);
  });
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function appendMessageToChat(text, role) {
  const chat = getActiveChat();
  chat.messages.push({ role, text });

  if (role === "user" && chat.title === "Yeni Sohbet") {
    chat.title = text.slice(0, 28) + (text.length > 28 ? "…" : "");
  }
  chat.mode = currentMode;
  saveChats();
  renderMessages();
  renderHistory();
}

async function handleSend(customText) {
  const text = (customText ?? messageInput.value).trim();
  if (!text) return;

  const currentChat = getActiveChat();
  const historySnapshot = currentChat.messages.slice(-10);

  appendMessageToChat(text, "user");
  messageInput.value = "";
  messageInput.style.height = "auto";

  const thinkingDiv = document.createElement("div");
  thinkingDiv.className = "msg ai";
  thinkingDiv.textContent = "Düşünüyor...";
  messagesEl.appendChild(thinkingDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        mode: currentMode,
        history: historySnapshot
      })
    });
    const data = await res.json();
    thinkingDiv.remove();

    if (!res.ok) {
      appendMessageToChat(`Hata: ${data.error || "Yanıt alınamadı."}`, "ai");
      return;
    }
    appendMessageToChat(data.reply, "ai");
  } catch {
    thinkingDiv.remove();
    appendMessageToChat("Bağlantı hatası oluştu. Lütfen tekrar dene.", "ai");
  }
}

sendBtn.addEventListener("click", () => handleSend());

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 120)}px`;
});

quickCards.forEach((card) => {
  card.addEventListener("click", () => {
    handleSend(card.dataset.prompt);
  });
});

syncModeUI(getActiveChat().mode || "Sohbet");
renderMessages();
renderHistory();
