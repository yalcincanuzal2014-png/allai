const menuBtn = document.getElementById("menuBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");

const newChatBtn = document.getElementById("newChatBtn");
const sidebarNewChat = document.getElementById("sidebarNewChat");
const welcomeScreen = document.getElementById("welcomeScreen");
const messagesEl = document.getElementById("messages");
const chatContainer = document.getElementById("chatContainer");

const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const modeBadge = document.getElementById("modeBadge");
const navItems = document.querySelectorAll(".nav-item");
const quickCards = document.querySelectorAll(".quick-card");

let currentMode = "Sohbet";

function openSidebar() {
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

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    navItems.forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    modeBadge.textContent = currentMode;
    closeSidebar();
  });
});

function resetChat() {
  messagesEl.innerHTML = "";
  welcomeScreen.style.display = "block";
  closeSidebar();
}

newChatBtn.addEventListener("click", resetChat);
sidebarNewChat.addEventListener("click", resetChat);

function addMessage(text, role) {
  welcomeScreen.style.display = "none";
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function handleSend(customText) {
  const text = (customText ?? messageInput.value).trim();
  if (!text) return;

  addMessage(text, "user");
  messageInput.value = "";
  messageInput.style.height = "auto";

  setTimeout(() => {
    addMessage(
      `[Arayüz Test Modu • ${currentMode}]\nMesajını aldım: "${text}"\n\nGerçek yapay zekâ bağlantısını (API) ve güvenli sunucu katmanını sonraki aşamada kurduğumuzda buradan gerçek yanıtlar alacaksın.`,
      "ai"
    );
  }, 350);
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
