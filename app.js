const navButtons = document.querySelectorAll("[data-workspace]");
const studyView = document.querySelector("#study-view");
const tradeView = document.querySelector("#trade-view");
const workspaceName = document.querySelector("#workspace-name");
const themeToggle = document.querySelector(".theme-toggle");
const themeIcon = document.querySelector(".theme-icon");

function setWorkspace(name) {
  const isStudy = name === "study";
  studyView.hidden = !isStudy;
  tradeView.hidden = isStudy;
  workspaceName.textContent = isStudy ? "Study Zone" : "Trade Desk";
  navButtons.forEach((button) => {
    const active = button.dataset.workspace === name;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  themeIcon.textContent = isDark ? "☼" : "☾";
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  localStorage.setItem("trady-theme", theme);
}

setTheme(localStorage.getItem("trady-theme") || "dark");
navButtons.forEach((button) => button.addEventListener("click", () => setWorkspace(button.dataset.workspace)));
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
});

const promptTargets = document.querySelectorAll("[data-prompt]");
promptTargets.forEach((button) => button.addEventListener("click", () => {
  const workspace = button.closest("#trade-view") ? "trade" : "study";
  setWorkspace(workspace);
  const input = document.querySelector(`#${workspace}-input`);
  input.value = button.dataset.prompt;
  input.focus();
}));

const localReplies = {
  study: "Let’s take this one step at a time. First, tell me what you already know about it, and we’ll build from there. I can explain the idea, show a simple example, and then help you try one yourself.",
  trade: "A useful way to approach this is to focus on the concept, not a prediction. Markets are uncertain, and no pattern guarantees an outcome. We can walk through how it works using a hypothetical example, then talk about the risks to consider.",
};

function appendMessage(container, text, author, type) {
  const message = document.createElement("div");
  message.className = `message ${type}-message`;
  const avatar = document.createElement("span");
  avatar.className = `message-avatar ${type === "user" ? "user-avatar" : type === "mentor" ? (container.id === "trade-messages" ? "trade-avatar" : "study-avatar") : ""}`;
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = type === "user" ? "J" : container.id === "trade-messages" ? "↗" : "✳";
  const content = document.createElement("div");
  content.className = "message-content";
  const meta = document.createElement("span");
  meta.className = "message-author";
  const name = document.createElement("span");
  name.textContent = author;
  const time = document.createElement("time");
  time.textContent = "just now";
  meta.append(name, time);
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  content.append(meta, paragraph);
  message.append(avatar, content);
  container.append(message);
  message.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function getMentorReply(workspace, prompt) {
  try {
    const response = await fetch("/api/mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace, message: prompt }),
    });
    if (!response.ok) throw new Error("Mentor service is unavailable");
    const result = await response.json();
    if (typeof result.reply !== "string" || !result.reply.trim()) throw new Error("Mentor returned an empty reply");
    return result.reply;
  } catch {
    return localReplies[workspace];
  }
}

document.querySelectorAll(".composer").forEach((form) => {
  const workspace = form.dataset.chat;
  const input = form.querySelector("textarea");
  const messages = document.querySelector(`#${workspace}-messages`);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const prompt = input.value.trim();
    if (!prompt) return;
    appendMessage(messages, prompt, "You", "user");
    input.value = "";
    const reply = await getMentorReply(workspace, prompt);
    appendMessage(messages, reply, "Your mentor", "mentor");
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
});

const rangeData = {
  "1D": "M0 170 C35 160 42 184 76 163 S118 136 143 149 S185 121 213 135 S248 157 276 126 S316 113 340 126 S377 100 405 112 S445 139 471 95 S512 110 537 86 S579 107 605 78 S648 91 673 58 S718 75 760 32",
  "1W": "M0 142 C34 130 45 148 77 126 S111 143 145 117 S181 102 215 127 S251 96 283 108 S319 128 350 91 S390 112 423 82 S458 94 491 73 S523 99 553 68 S590 83 620 60 S665 74 692 45 S730 58 760 28",
  "1M": "M0 175 C27 166 48 190 77 158 S112 135 143 154 S178 129 209 143 S247 104 278 126 S317 118 347 134 S384 98 414 113 S451 122 482 85 S516 103 547 78 S581 94 614 70 S647 86 679 61 S718 77 760 38",
  "1Y": "M0 184 C30 163 47 173 79 150 S113 168 144 137 S178 149 210 119 S246 132 278 105 S312 126 345 92 S378 107 410 80 S444 102 477 69 S511 91 543 60 S577 84 611 54 S646 69 679 48 S721 57 760 25",
};

document.querySelectorAll("[data-range]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-range]").forEach((range) => {
      const selected = range === button;
      range.classList.toggle("selected", selected);
      range.setAttribute("aria-pressed", String(selected));
    });
    const line = document.querySelector(".chart-line");
    const area = document.querySelector(".chart-area");
    const path = rangeData[button.dataset.range];
    line.setAttribute("d", path);
    area.setAttribute("d", `${path} L760 220 L0 220 Z`);
  });
});
