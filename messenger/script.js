const relay1 = ['https:/', 'https://herokuapp.com', 'gun'].join('/');
const relay2 = ['https:/', 'peer.wallie.io', 'gun'].join('/');
const gun = Gun([relay1, relay2]);

const appRoot = gun.get('onlytext_messenger_v1');
const usersNode = appRoot.get('users');
const chatsNode = appRoot.get('chats');

let currentUser = JSON.parse(localStorage.getItem('onlyTextUser') || 'null');
let savedContacts = JSON.parse(localStorage.getItem('onlyTextContacts') || '[]');
let activePeer = null;
let renderedMsgIds = new Set();

const authScreen = document.getElementById('authScreen');
const appScreen = document.getElementById('appScreen');
const authError = document.getElementById('authError');

function normalizeNick(raw) {
  return raw.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
}

function sanitizeMessage(text) {
  return text.replace(/https?:\/\/\S+/gi, '[ссылка запрещена]').trim();
}

function enterApp(user) {
  currentUser = user;
  localStorage.setItem('onlyTextUser', JSON.stringify(user));

  usersNode.get(user.nickname).put({
    nickname: user.nickname,
    displayName: user.displayName
  });

  document.getElementById('myDisplayName').textContent = user.displayName;
  document.getElementById('myNickname').textContent = '@' + user.nickname;

  authScreen.classList.add('hidden');
  appScreen.classList.remove('hidden');
  renderContacts();
}

document.getElementById('loginBtn').addEventListener('click', () => {
  const dName = document.getElementById('displayNameInput').value.trim();
  const nick = normalizeNick(document.getElementById('nicknameInput').value);

  if (dName.length < 2) {
    authError.textContent = 'Введи имя (минимум 2 символа)';
    return;
  }
  if (nick.length < 3) {
    authError.textContent = 'Nickname должен быть от 3 латинских букв/цифр';
    return;
  }
  authError.textContent = '';
  enterApp({ displayName: dName, nickname: nick });
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('onlyTextUser');
  location.reload();
});

function searchFriend() {
  const raw = document.getElementById('searchInput').value;
  const queryNick = normalizeNick(raw);
  const resEl = document.getElementById('searchResult');

  if (!queryNick) return;
  if (queryNick === currentUser.nickname) {
    resEl.textContent = 'Это твой собственный ник 🙂';
    return;
  }

  resEl.textContent = 'Поиск @' + queryNick + '...';

  usersNode.get(queryNick).once((data) => {
    if (data && data.nickname) {
      resEl.innerHTML = '';
      const peer = { nickname: data.nickname, displayName: data.displayName || data.nickname };
      addContact(peer);
      openChat(peer);
    } else {
      resEl.innerHTML = `Пользователь <b>@${queryNick}</b> пока не заходил. <button type="button" id="forceOpenBtn" style="background:none;border:none;color:#60a5fa;text-decoration:underline;cursor:pointer;">Всё равно написать</button>`;
      const btn = document.getElementById('forceOpenBtn');
      if (btn) {
        btn.onclick = () => {
          const peer = { nickname: queryNick, displayName: '@' + queryNick };
          addContact(peer);
          openChat(peer);
          resEl.textContent = '';
        };
      }
    }
  });
}

document.getElementById('searchBtn').addEventListener('click', searchFriend);
document.getElementById('searchInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchFriend();
});

function addContact(peer) {
  if (!savedContacts.some(c => c.nickname === peer.nickname)) {
    savedContacts.unshift(peer);
    localStorage.setItem('onlyTextContacts', JSON.stringify(savedContacts));
  }
  renderContacts();
}

function renderContacts() {
  const listEl = document.getElementById('contactsList');
  listEl.innerHTML = '';
  savedContacts.forEach(c => {
    const div = document.createElement('div');
    div.className = 'contact-item' + (activePeer && activePeer.nickname === c.nickname ? ' active' : '');
    div.innerHTML = `<div class="contact-name">${c.displayName}</div><div class="contact-nick">@${c.nickname}</div>`;
    div.onclick = () => openChat(c);
    listEl.appendChild(div);
  });
}

function getRoomId(nick1, nick2) {
  return [nick1, nick2].sort().join('__');
}

function openChat(peer) {
  activePeer = peer;
  renderedMsgIds.clear();
  renderContacts();

  document.getElementById('chatPeerName').textContent = peer.displayName;
  document.getElementById('chatPeerNick').textContent = '@' + peer.nickname;
  document.getElementById('msgInput').disabled = false;
  document.getElementById('sendBtn').disabled = false;

  const box = document.getElementById('messagesBox');
  box.innerHTML = '';

  appScreen.classList.add('chat-open');

  const roomId = getRoomId(currentUser.nickname, peer.nickname);
  chatsNode.get(roomId).map().on((msg, id) => {
    if (!msg || !msg.text || renderedMsgIds.has(id)) return;
    if (activePeer?.nickname !== peer.nickname) return;

    renderedMsgIds.add(id);
    const bubble = document.createElement('div');
    const isMe = msg.sender === currentUser.nickname;
    bubble.className = 'msg-bubble ' + (isMe ? 'me' : 'them');

    const timeStr = msg.time
      ? new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    bubble.textContent = msg.text;
    const timeSpan = document.createElement('span');
    timeSpan.className = 'msg-time';
    timeSpan.textContent = timeStr;
    bubble.appendChild(timeSpan);

    box.appendChild(bubble);
    box.scrollTop = box.scrollHeight;
  });
}

document.getElementById('mobileBackBtn').addEventListener('click', () => {
  appScreen.classList.remove('chat-open');
});

document.querySelectorAll('.emoji-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById('msgInput');
    if (input.disabled) return;
    input.value += btn.textContent;
    input.focus();
  });
});

document.getElementById('sendForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!activePeer) return;
  const input = document.getElementById('msgInput');
  const text = sanitizeMessage(input.value);
  if (!text) return;

  const roomId = getRoomId(currentUser.nickname, activePeer.nickname);
  chatsNode.get(roomId).set({
    sender: currentUser.nickname,
    text: text,
    time: Date.now()
  });

  input.value = '';
});

if (currentUser) {
  enterApp(currentUser);
}
