import { firebaseConfig } from './firebase-config.js';
import { telegramConfig } from './telegram-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getFirestore, collection, addDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const isConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== 'REPLACE_ME';

const isTelegramConfigured = telegramConfig.botToken && telegramConfig.botToken !== 'REPLACE_ME'
  && telegramConfig.chatId && telegramConfig.chatId !== 'REPLACE_ME';

function notifyTelegram(wish) {
  if (!isTelegramConfigured) return;
  const meta = TYPE_META[wish.type] || TYPE_META.other;
  let text = `${meta.icon} Новая хотелка (${meta.label.toLowerCase()})\n\n${wish.title}`;
  if (wish.note) text += `\n${wish.note}`;
  if (wish.link) text += `\n${wish.link}`;

  const url = `https://api.telegram.org/bot${telegramConfig.botToken}/sendMessage`;
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: telegramConfig.chatId, text })
  }).catch(err => console.error('Telegram notify failed', err));
}

const TYPE_META = {
  gift: { icon: '🎁', label: 'Подарить' },
  action: { icon: '📅', label: 'Организовать' },
  other: { icon: '💭', label: 'Другое' }
};

const listEl = document.getElementById('wish-list');
const statusEl = document.getElementById('list-status');
const emptyEl = document.getElementById('empty-state');
const form = document.getElementById('wish-form');
const addToggle = document.getElementById('add-toggle');
const cancelBtn = document.getElementById('cancel-btn');
const backBtn = document.getElementById('back-btn');
const formError = document.getElementById('form-error');
const toast = document.getElementById('toast');

const typePicker = document.getElementById('type-picker');
const typeCards = [...typePicker.querySelectorAll('.type-card')];
const giftFields = document.getElementById('gift-fields');
const titleLabel = document.getElementById('wish-title-label');
const filterTabs = document.getElementById('filter-tabs');
const filterButtons = [...filterTabs.querySelectorAll('.filter-btn')];

let selectedType = 'gift';
let currentFilter = 'all';
let latestWishes = [];

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2200);
}

function applyTypeToForm(type) {
  selectedType = type;
  giftFields.classList.toggle('hidden', type !== 'gift');
  titleLabel.textContent = type === 'action' ? 'Что организовать? *' : 'Что хочешь? *';
}

function showTypePicker() {
  typePicker.classList.remove('hidden');
  form.classList.add('hidden');
  addToggle.classList.add('hidden');
}

function closeAddFlow() {
  form.reset();
  formError.classList.add('hidden');
  form.classList.add('hidden');
  typePicker.classList.add('hidden');
  addToggle.classList.remove('hidden');
}

typeCards.forEach(card => {
  card.addEventListener('click', () => {
    applyTypeToForm(card.dataset.type);
    typePicker.classList.add('hidden');
    form.classList.remove('hidden');
    document.getElementById('wish-title').focus();
  });
});

backBtn.addEventListener('click', () => {
  form.classList.add('hidden');
  typePicker.classList.remove('hidden');
});

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    filterButtons.forEach(b => b.classList.toggle('active', b === btn));
    renderWishes();
  });
});

addToggle.addEventListener('click', showTypePicker);

cancelBtn.addEventListener('click', closeAddFlow);

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(ts) {
  if (!ts || !ts.toDate) return '';
  const d = ts.toDate();
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function renderWishes() {
  statusEl.classList.add('hidden');
  listEl.innerHTML = '';

  const wishes = currentFilter === 'all'
    ? latestWishes
    : latestWishes.filter(w => (w.type || 'other') === currentFilter);

  if (wishes.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  for (const wish of wishes) {
    const type = wish.type || 'other';
    const meta = TYPE_META[type] || TYPE_META.other;
    const li = document.createElement('li');
    li.className = 'wish-card';

    const thumb = wish.image
      ? `<img class="wish-thumb" src="${escapeHtml(wish.image)}" alt="" onerror="this.outerHTML='<div class=&quot;wish-thumb-fallback&quot;>${meta.icon}</div>'">`
      : `<div class="wish-thumb-fallback">${meta.icon}</div>`;

    const link = wish.link
      ? `<a class="wish-link" href="${escapeHtml(wish.link)}" target="_blank" rel="noopener noreferrer">Смотреть →</a>`
      : '';

    const note = wish.note
      ? `<p class="wish-note">${escapeHtml(wish.note)}</p>`
      : '';

    li.innerHTML = `
      ${thumb}
      <div class="wish-body">
        <div class="wish-title-row">
          <span class="wish-badge type-${type}">${meta.icon} ${meta.label}</span>
        </div>
        <p class="wish-title">${escapeHtml(wish.title)}</p>
        ${note}
        <div class="wish-meta">
          ${link}
          <span class="wish-date">${formatDate(wish.createdAt)}</span>
          <span class="wish-actions">
            <button class="wish-delete" type="button" title="Удалить">✕</button>
          </span>
        </div>
      </div>
    `;

    li.querySelector('.wish-delete').addEventListener('click', async () => {
      if (!confirm('Убрать эту хотелку из списка?')) return;
      try {
        await deleteDoc(doc(db, 'wishes', wish.id));
        showToast('Удалено');
      } catch (e) {
        showToast('Не получилось удалить');
      }
    });

    listEl.appendChild(li);
  }
}

let db;

if (!isConfigured) {
  statusEl.textContent = 'Сайт почти готов: нужно подключить базу данных (см. js/firebase-config.js).';
} else {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);

  const wishesQuery = query(collection(db, 'wishes'), orderBy('createdAt', 'desc'));

  onSnapshot(wishesQuery, (snapshot) => {
    latestWishes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderWishes();
  }, (err) => {
    statusEl.classList.remove('hidden');
    statusEl.textContent = 'Не удалось загрузить список. Проверь настройки Firebase.';
    console.error(err);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.classList.add('hidden');

    const title = document.getElementById('wish-title').value.trim();
    const note = document.getElementById('wish-note').value.trim();
    const link = selectedType === 'gift' ? document.getElementById('wish-link').value.trim() : '';
    const image = selectedType === 'gift' ? document.getElementById('wish-image').value.trim() : '';

    if (!title) {
      formError.textContent = 'Напиши, что ты хочешь :)';
      formError.classList.remove('hidden');
      return;
    }

    const submitBtn = form.querySelector('.btn-primary');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Добавляю…';

    try {
      await addDoc(collection(db, 'wishes'), {
        type: selectedType, title, note, link, image,
        createdAt: serverTimestamp()
      });
      notifyTelegram({ type: selectedType, title, note, link });
      closeAddFlow();
      showToast('Хотелка добавлена 💛');
    } catch (err) {
      console.error(err);
      formError.textContent = 'Что-то пошло не так, попробуй ещё раз.';
      formError.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Добавить в список';
    }
  });
}
