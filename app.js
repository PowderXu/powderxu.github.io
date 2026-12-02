import { previewReply } from "./profile.js";
import { CHAT_API_BASE } from "./config.js";
import { readTextStream } from "./stream.js";

const dialog = document.querySelector("#chat-dialog");
const input = document.querySelector("#chat-input");
const form = document.querySelector("#chat-form");
const messages = document.querySelector("#chat-messages");
const welcome = messages.firstElementChild.cloneNode(true);
const send = document.querySelector("#chat-send");
const status = document.querySelector("#chat-status");
const reset = document.querySelector("#chat-reset");
let mode = "checking";
let history = [];
let busy = false;
let opener;
let activeRequest;
let connectionNeedsRetry = false;

function setMode(next) {
  mode = next;
  document.querySelector("#chat-mode").textContent =
    next === "live"
      ? "Résumé assistant · AI conversation"
      : next === "unavailable"
        ? "Résumé assistant · connection unavailable"
        : "Résumé assistant · FAQ preview";
  document.querySelector("#chat-disclosure").textContent =
    next === "live"
      ? "AI can make mistakes · verify against the résumé"
      : next === "unavailable"
        ? "Please try again later or contact Fangze"
        : "FAQ preview · prepared answers, no AI call";
}
async function checkConnection() {
  try {
    const response = await fetch(`${CHAT_API_BASE}/api/status`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error("Unavailable");
    const info = await response.json();
    if (!["live", "preview"].includes(info.mode))
      throw new Error("Invalid status");
    setMode(info.mode);
    connectionNeedsRetry = false;
  } catch {
    setMode(CHAT_API_BASE ? "unavailable" : "preview");
    connectionNeedsRetry = true;
  }
}
const connectionReady = checkConnection();

document.querySelectorAll("[data-open-chat]").forEach((button) =>
  button.addEventListener("click", () => {
    opener = button;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    input.focus();
  }),
);
document
  .querySelector("#chat-close")
  .addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  }
});
dialog.addEventListener("close", () => {
  document.body.style.overflow = "";
  opener?.focus();
});

function addMessage(role, text) {
  const item = document.createElement("div");
  item.className = `chat-message ${role}`;
  const label = document.createElement("span");
  label.className = "message-label";
  label.textContent = role === "user" ? "YOU" : "FANGZE’S ASSISTANT";
  const content = document.createElement("p");
  content.className = "message-text";
  content.textContent = text;
  item.append(label, content);
  messages.append(item);
  messages.scrollTop = messages.scrollHeight;
  return { item, content };
}
function addSource(item, href, label) {
  const link = document.createElement("a");
  link.href = href;
  link.className = "message-source";
  link.textContent = `${label} ↗`;
  if (href.startsWith("https://")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else
    link.addEventListener("click", () => {
      dialog.close();
    });
  item.append(link);
}

async function ask(question) {
  question = question.trim();
  if (!question || question.length > 1200 || busy) return;
  busy = true;
  send.disabled = true;
  reset.disabled = true;
  input.value = "";
  input.style.height = "";
  messages.querySelector(".chat-welcome")?.remove();
  addMessage("user", question);
  status.textContent = "Preparing an answer…";
  let answer;
  try {
    await connectionReady;
    if (connectionNeedsRetry) await checkConnection();
    if (mode === "unavailable")
      throw new Error(
        "The chat service is unavailable. Please try again later or email Fangze.",
      );
    if (mode === "preview") {
      const reply = previewReply(question);
      answer = addMessage("assistant", reply.text);
      addSource(answer.item, reply.href, reply.label);
    } else {
      activeRequest = new AbortController();
      const response = await fetch(`${CHAT_API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history.slice(-4), { role: "user", content: question }],
        }),
        signal: AbortSignal.any([
          activeRequest.signal,
          AbortSignal.timeout(45000),
        ]),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
          error.error || "The chat service is unavailable. Please try again.",
        );
      }
      answer = addMessage("assistant", "");
      status.textContent = "Writing an answer…";
      await readTextStream(response.body, (delta) => {
        answer.content.textContent += delta;
        messages.scrollTop = messages.scrollHeight;
      });
      if (!answer.content.textContent.trim())
        throw new Error("No answer was returned. Please try again.");
      history.push(
        { role: "user", content: question },
        { role: "assistant", content: answer.content.textContent },
      );
      history = history.slice(-4);
      addSource(answer.item, "#experience", "Explore the résumé");
    }
    status.textContent = "";
  } catch (error) {
    if (answer && !answer.content.textContent) answer.item.remove();
    status.textContent =
      error.name === "TimeoutError"
        ? "The answer took too long. Please try again."
        : error.message;
    input.value = question;
  } finally {
    busy = false;
    activeRequest = undefined;
    send.disabled = false;
    reset.disabled = false;
    messages.scrollTop = messages.scrollHeight;
    if (dialog.open) input.focus();
  }
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  ask(input.value);
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    form.requestSubmit();
  }
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 90)}px`;
});
messages.addEventListener("click", (event) => {
  const question = event.target.closest("[data-question]");
  if (question) ask(question.dataset.question);
});
reset.addEventListener("click", () => {
  history = [];
  messages.replaceChildren(welcome.cloneNode(true));
  status.textContent = "";
  input.value = "";
  input.style.height = "";
  input.focus();
});
window.addEventListener("pagehide", () => activeRequest?.abort());
