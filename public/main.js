const socket = io();

const clientsTotal = document.getElementById("clients-total");

const messageContainer = document.getElementById("message-container");
const nameInput = document.getElementById("name-input");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const messageTone = new Audio("/message-tone.mp3");
messageTone.preload = "auto";

let soundUnlocked = false;

function unlockMessageTone() {
  if (soundUnlocked) return;

  const originalVolume = messageTone.volume;
  messageTone.volume = 0;
  messageTone.play()
    .then(() => {
      messageTone.pause();
      messageTone.currentTime = 0;
      messageTone.volume = originalVolume;
      soundUnlocked = true;
    })
    .catch(() => {
      messageTone.volume = originalVolume;
    });
}

document.addEventListener("pointerdown", unlockMessageTone, { once: true });
document.addEventListener("keydown", unlockMessageTone, { once: true });

messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendMessage();
});

socket.on("clients-total", (data) => {
  clientsTotal.innerText = `Total Clients: ${data}`;
});

function sendMessage() {
  const message = messageInput.value.trim();
  if (message === "") return;
  const data = {
    name: nameInput.value.trim() || "Guest",
    message,
    dateTime: new Date(),
  };
  socket.emit("message", data);
  addMessageToUI(true, data);
  messageInput.value = "";
}

socket.on("chat-message", (data) => {
  addMessageToUI(false, data);
  playMessageTone();
});

function playMessageTone() {
  messageTone.currentTime = 0;
  messageTone.play().catch(() => {});
}

function addMessageToUI(isOwnMessage, data) {
  clearFeedback();
  const element = ` 
        <li class="${isOwnMessage ? "message-right" : "message-left"}">
          <p class="message">
            ${data.message} 
            <span>${data.name} * ${moment(data.dateTime).fromNow()}</span>
          </p>
        </li>`;

  messageContainer.innerHTML += element;
  scrollToBottom();
}

function scrollToBottom() {
  messageContainer.scrollTo(0, messageContainer.scrollHeight);
}

messageInput.addEventListener("focus", (e) => {
  socket.emit("feedback", {
    feedback: `${nameInput.value.trim()} is typing a message...`,
  });
});

messageInput.addEventListener("keypress", (e) => {
  socket.emit("feedback", {
    feedback: `${nameInput.value.trim()} is typing a message...`,
  });
});

messageInput.addEventListener("blur", (e) => {
  socket.emit("feedback", {
    feedback: "",
  });
});

socket.on("feedback", (data) => {
  clearFeedback();
  if (!data.feedback) return;
  const element = `
  <li class="message-feedback">
          <p class="feedback" id="feedback">${data.feedback}</p>
        </li>
  `;
  messageContainer.innerHTML += element;
});

function clearFeedback() {
  document.querySelectorAll("li.message-feedback").forEach((element) => {
    element.parentNode.removeChild(element);
  });
}
