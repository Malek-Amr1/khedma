/* chat.js - chat between learner and tutor. New messages are fetched every 3 seconds (polling). */
document.body.dataset.needsLogin = 'yes';
const requestId = getParam('id');
const chatBox = document.getElementById('chat-box');
let currentUser = null;
let lastMessageId = 0;   // id of the newest message we already show

// Show the request info and the buttons (complete / paid / rate)
async function loadRequest() {
  const result = await api('/api/requests/' + requestId);
  if (!result.ok) return showMessage(result.data.error, 'error');
  const r = result.data;

  document.getElementById('chat-title').textContent = r.lecture_title;
  document.getElementById('chat-info').textContent = 'Learner: ' + r.learner_name + ' - Tutor: ' + (r.tutor_name || 'none yet') +
    ' - Status: ' + r.status + ' - ' + (r.is_paid ? 'Paid' : 'Unpaid');

  const actions = document.getElementById('chat-actions');
  actions.innerHTML = '';
  if (currentUser.id === r.learner_id && r.status === 'accepted') {
    actions.innerHTML += '<button id="complete-button">Mark session as completed</button>';
  }
  if (currentUser.id === r.learner_id && r.tutor_id && r.budget > 0 && !r.is_paid) {
    actions.innerHTML += '<button id="paid-button">Mark as paid</button>';
  }
  if (currentUser.id === r.learner_id && r.status === 'completed') {
    actions.innerHTML += '<a class="button" href="rating.html?id=' + r.id + '">Rate the tutor</a>';
  }
  if (r.status !== 'accepted') document.getElementById('chat-form').classList.add('hidden');

  const completeButton = document.getElementById('complete-button');
  if (completeButton) completeButton.addEventListener('click', () => changeStatus('complete'));
  const paidButton = document.getElementById('paid-button');
  if (paidButton) paidButton.addEventListener('click', () => changeStatus('paid'));
}

// Call /complete or /paid, then reload the info
async function changeStatus(action) {
  const result = await api('/api/requests/' + requestId + '/' + action, 'POST');
  if (!result.ok) return showMessage(result.data.error, 'error');
  showMessage(result.data.message, 'success');
  loadRequest();
}

// Ask the server for messages newer than the last one we have
async function loadMessages() {
  const result = await api('/api/chat/' + requestId + '/messages?after=' + lastMessageId);
  if (!result.ok) return showMessage(result.data.error, 'error');

  for (const m of result.data) {
    const mine = m.sender_id === currentUser.id ? ' mine' : '';
    chatBox.innerHTML += '<div class="bubble' + mine + '"><div class="sender">' + escapeHtml(m.sender_name) +
      '</div>' + escapeHtml(m.text) + '</div>';
    lastMessageId = m.id;
  }
  if (result.data.length > 0) chatBox.scrollTop = chatBox.scrollHeight;
}

// Send a message
document.getElementById('chat-form').addEventListener('submit', async function (event) {
  event.preventDefault();
  const input = document.getElementById('chat-text');
  const text = input.value.trim();
  if (!text) return showMessage('Write a message first.', 'error');

  const result = await api('/api/chat/' + requestId + '/messages', 'POST', { text: text });
  if (!result.ok) return showMessage(result.data.error, 'error');
  input.value = '';
  loadMessages();
});

// Start the page
async function start() {
  currentUser = await requireUser();
  if (!currentUser) return;
  await loadRequest();
  await loadMessages();
  setInterval(loadMessages, 3000);
}
start();
