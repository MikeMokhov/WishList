import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getFirestore, collection, addDoc, deleteDoc, doc,
  onSnapshot, query, orderBy, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const isConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== 'REPLACE_ME';

const listEl = document.getElementById('wish-list');
const statusEl = document.getElementById('list-status');
const emptyEl = document.getElementById('empty-state');
const form = document.getElementById('wish-form');
const addCard = document.getElementById('add-card');
const addToggle = document.getElementById('add-toggle');
const cancelBtn = document.getElementById('cancel-btn');
const formError = document.getElementById('form-error');
const toast = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2200);
}

addToggle.addEventListener('click', () => {
  form.classList.toggle('hidden');
  addToggle.classList.toggle('hidden');
  if (!form.classList.contains('hidden')) {
    document.getElementById('wish-title').focus();
  }
});

cancelBtn.addEventListener('click', () => {
  form.reset();
  formError.classList.add('hidden');
  form.classList.add('hidden');
  addToggle.classList.remove('hidden');
});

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

function renderWishes(wishes) {
  statusEl.classList.add('hidden');
  listEl.innerHTML = '';

  if (wishes.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  for (const wish of wishes) {
    const li = document.createElement('li');
    li.className = 'wish-card';

    const thumb = wish.image
      ? `<img class="wish-thumb" src="${escapeHtml(wish.image)}" alt="" onerror="this.outerHTML='<div class=&quot;wish-thumb-fallback&quot;>🎁</div>'">`
      : `<div class="wish-thumb-fallback">🎁</div>`;

    const link = wish.link
      ? `<a class="wish-link" href="${escapeHtml(wish.link)}" target="_blank" rel="noopener noreferrer">Смотреть →</a>`
      : '';

    const note = wish.note
      ? `<p class="wish-note">${escapeHtml(wish.note)}</p>`
      : '';

    li.innerHTML = `
      ${thumb}
      <div class="wish-body">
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
    const wishes = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderWishes(wishes);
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
    const link = document.getElementById('wish-link').value.trim();
    const image = document.getElementById('wish-image').value.trim();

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
        title, note, link, image,
        createdAt: serverTimestamp()
      });
      form.reset();
      form.classList.add('hidden');
      addToggle.classList.remove('hidden');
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
