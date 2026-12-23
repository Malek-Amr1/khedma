/* chat.js - chat between learner and tutor. The page asks for new messages every 3 seconds. */
const requestId = Number(getParam('id'));
const chatBox = document.getElementById('chat-box');
let currentUser = null;    // filled after the login check
let lastMessageId = 0;     // id of the newest message on the page
let lastStatus = '';       // 'accepted' or 'completed'

// Show the session info and the buttons (complete / paid / rate)
function loadRequest() {
  api('GET', 'requests.php?action=details&id=' + requestId, null, function (ok, r) {
    if (!ok) return showMessage(r.error, 'error');

    const payment = r.budget > 0 ? priceText(r.budget) + (r.is_paid ? ' (paid)' : ' (not paid)') : 'Free';
    document.getElementById('chat-title').textContent = r.lecture_title;
    document.getElementById('chat-info').textContent =
      'Learner: ' + r.learner_name + ' - Tutor: ' + r.tutor_name + ' - Status: ' + r.status + ' - ' + payment;

    const isLearner = currentUser.id === r.learner_id;
    let html = '';
    if (isLearner && r.status === 'accepted') {
      html += '<button type="button" data-action="complete">Mark session as completed</button>';
    }
    if (isLearner && r.budget > 0 && !r.is_paid) {
      html += '<button type="button" data-action="paid">Mark as paid</button>';
    }
    if (isLearner && r.status === 'completed' && !r.is_rated) {
      html += '<a class="button" href="rating.html?id=' + r.id + '">Rate the tutor</a>';
    }
    document.getElementById('chat-actions').innerHTML = html;

    // No new messages after the session is completed
    document.getElementById('chat-form').classList.toggle('hidden', r.status !== 'accepted');
  });
}

// One click handler for the "complete" and "paid" buttons
document.getElementById('chat-actions').addEventListener('click', function (event) {
  const action = event.target.dataset.action;
  if (!action) return;
  api('POST', 'requests.php?action=' + action + '&id=' + requestId, null, function (ok, data) {
    showMessage(ok ? data.message : data.error, ok ? 'success' : 'error');
    loadRequest();
  });
});

// Add one message to the chat box
function addMessage(m) {
  const mine = m.sender_id === currentUser.id ? ' mine' : '';
  chatBox.insertAdjacentHTML('beforeend',
    '<div class="bubble' + mine + '"><div class="sender">' + escapeHtml(m.sender_name) + '</div>' +
    escapeHtml(m.text) + '</div>');
  lastMessageId = m.id;
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Ask the server for messages newer than the last one we have
function loadMessages() {
  api('GET', 'chat.php?id=' + requestId + '&after=' + lastMessageId, null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');

    for (const m of data.messages) {
      if (m.id > lastMessageId) addMessage(m);    // never show a message twice
    }
    // The session info changes when the learner completes the session
    if (data.status !== lastStatus) {
      lastStatus = data.status;
      loadRequest();
    }
  });
}

// Send a message
document.getElementById('chat-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['chat-text'])) return;

  api('POST', 'chat.php?id=' + requestId, { text: getValue('chat-text') }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    document.getElementById('chat-text').value = '';
    loadMessages();
  });
});

// Start
requireUser(function (user) {
  currentUser = user;
  loadMessages();
  setInterval(loadMessages, 3000);
});
