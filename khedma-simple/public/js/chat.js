/* chat.js - chat between learner and tutor. New messages are fetched every 3 seconds (polling). */
const requestId = getParam('id');
const chatBox = document.getElementById('chat-box');
const currentUser = requireUser();
let lastMessageId = 0;   // id of the newest message we already show

// Show the request info and the buttons (complete / paid / rate)
function loadRequest() {
  api('GET', '/api/requests/' + requestId, null, function (ok, r) {
    if (!ok) return showMessage(r.error, 'error');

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
    if (completeButton) completeButton.addEventListener('click', function () { changeStatus('complete'); });
    const paidButton = document.getElementById('paid-button');
    if (paidButton) paidButton.addEventListener('click', function () { changeStatus('paid'); });
  });
}

// Call /complete or /paid, then reload the info
function changeStatus(action) {
  api('POST', '/api/requests/' + requestId + '/' + action, null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showMessage(data.message, 'success');
    loadRequest();
  });
}

// Ask the server for messages newer than the last one we have
function loadMessages() {
  api('GET', '/api/chat/' + requestId + '/messages?after=' + lastMessageId, null, function (ok, messages) {
    if (!ok) return showMessage(messages.error, 'error');

    for (const m of messages) {
      const mine = m.sender_id === currentUser.id ? ' mine' : '';
      chatBox.innerHTML += '<div class="bubble' + mine + '"><div class="sender">' + escapeHtml(m.sender_name) +
        '</div>' + escapeHtml(m.text) + '</div>';
      lastMessageId = m.id;
    }
    if (messages.length > 0) chatBox.scrollTop = chatBox.scrollHeight;
  });
}

// Send a message
document.getElementById('chat-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const input = document.getElementById('chat-text');
  const text = input.value.trim();
  if (!text) return showMessage('Write a message first.', 'error');

  api('POST', '/api/chat/' + requestId + '/messages', { text: text }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    input.value = '';
    loadMessages();
  });
});

// Start the page (only if someone is logged in)
if (currentUser) {
  loadRequest();
  loadMessages();
  setInterval(loadMessages, 3000);
}
