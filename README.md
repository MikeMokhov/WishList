# Мои хотелки 💌

Простой мобильный сайт-вишлист: она открывает ссылку с телефона, пишет свои
желания (текст + опционально ссылка/фото), ты видишь список в реальном времени.

## Что нужно сделать, чтобы сайт заработал

Сайт уже свёрстан и готов, но данные (сами хотелки) хранятся в Firebase —
бесплатной базе данных от Google. Без неё список будет пустым и ничего не
сохранится. Настройка — 5 минут, один раз.

### 1. Создать проект Firebase

1. Зайди на https://console.firebase.google.com и войди под своим Google-аккаунтом.
2. Нажми **Add project** / «Добавить проект», дай любое имя (например `wishlist`).
3. Google Analytics можно отключить — он не нужен.

### 2. Включить Firestore

1. В меню слева выбери **Build → Firestore Database**.
2. Нажми **Create database**.
3. Выбери любой регион (например `eur3 (europe-west)`).
4. Режим — **Start in test mode** (потом заменим правила на свои, см. ниже).

### 3. Добавить веб-приложение и получить конфиг

1. На главной странице проекта нажми на значок **`</>`** (Web app).
2. Дай приложению имя, **Firebase Hosting подключать не нужно**.
3. Скопируй объект `firebaseConfig`, который тебе покажут — он выглядит так:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "wishlist-xxxx.firebaseapp.com",
  projectId: "wishlist-xxxx",
  storageBucket: "wishlist-xxxx.appspot.com",
  messagingSenderId: "...",
  appId: "..."
};
```

4. Открой файл [`js/firebase-config.js`](js/firebase-config.js) в этом проекте
   и вставь свои значения вместо `"REPLACE_ME"`.

Это не секретный ключ — его можно спокойно держать в открытом репозитории.
Доступ к данным регулируется правилами Firestore, а не этим объектом.

### 4. Настроить правила безопасности Firestore

Тестовый режим сам отключится через 30 дней. Замени правила на постоянные:
в консоли Firebase → **Firestore Database → Rules**, вставь:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /wishes/{wishId} {
      allow read, write: if true;
    }
  }
}
```

Это открытый доступ на чтение/запись только к коллекции `wishes` — этого
достаточно для личного сайта на двоих. Если захочешь закрыть сайт от чужих
глаз, можно добавить пароль/токен — скажи, и мы это добавим.

## Публикация на GitHub Pages

Репозиторий: https://github.com/MikeMokhov/WishList

1. После того как я запушу код, зайди в репозиторий на GitHub.
2. **Settings → Pages**.
3. В разделе **Build and deployment**: Source = `Deploy from a branch`,
   Branch = `main`, папка `/ (root)`.
4. Сохрани — через минуту сайт будет доступен по адресу:

```
https://mikemokhov.github.io/WishList/
```

Эту ссылку и открывай с телефона (своего и её).

## Структура проекта

```
index.html          — разметка страницы
css/style.css        — стили (нежный минимализм)
js/firebase-config.js — сюда вставляешь свой конфиг Firebase
js/app.js            — вся логика: добавление/чтение/удаление хотелок
```
