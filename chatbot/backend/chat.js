// ─── State ────────────────────────────────────────────────────────────────────
let messages = [];
let isWaiting = false;

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const chatBody   = document.getElementById("chatBody");
const userInput  = document.getElementById("userInput");
const sendBtn    = document.getElementById("send");

// ─── Helpers ──────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function scrollToBottom() {
  chatBody.scrollTop = chatBody.scrollHeight;
}

// Show the animated typing indicator (3 bouncing dots)
function showTypingIndicator() {
  const el = document.createElement("div");
  el.className = "message bot-message typing-indicator";
  el.id = "typingIndicator";
  el.innerHTML = `
    <div class="bubble-avatar">X</div>
    <div class="bubble bot-bubble typing-bubble">
      <span></span><span></span><span></span>
    </div>
  `;
  chatBody.appendChild(el);
  scrollToBottom();
}

function removeTypingIndicator() {
  const el = document.getElementById("typingIndicator");
  if (el) el.remove();
}

// Append a chat message bubble to the chat body
function appendMessage(role, text) {
  const isBot = role === "assistant";
  const wrapper = document.createElement("div");
  wrapper.className = `message ${isBot ? "bot-message" : "user-message"}`;

  if (isBot) {
    wrapper.innerHTML = `
      <div class="bubble-avatar">X</div>
      <div class="bubble bot-bubble">${escapeHtml(text)}</div>
    `;
  } else {
    wrapper.innerHTML = `
      <div class="bubble user-bubble">${escapeHtml(text)}</div>
    `;
  }

  chatBody.appendChild(wrapper);
  scrollToBottom();
}

// ─── Core send logic ──────────────────────────────────────────────────────────
async function sendMessage() {
  if (isWaiting) return;

  const userMessage = userInput.value.trim();
  if (!userMessage) return;

  // Update UI
  userInput.value = "";
  userInput.disabled = true;
  sendBtn.disabled = true;
  isWaiting = true;

  // Add to history and render
  messages.push({ role: "user", content: userMessage });
  appendMessage("user", userMessage);
  showTypingIndicator();

  try {
    const res = await fetch("http://localhost:5000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: messages })
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Server error");

    removeTypingIndicator();
    appendMessage("assistant", data.reply);
    messages.push({ role: "assistant", content: data.reply });

  } catch (err) {
    removeTypingIndicator();
    appendMessage("assistant", "My apologies — something went wrong. Please try again shortly.");
    console.error(err);
  } finally {
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
    isWaiting = false;
  }
}

// ─── Event listeners ──────────────────────────────────────────────────────────
sendBtn.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});