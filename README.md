# Movie Library

Мобільний застосунок для перегляду каталогів фільмів, пошуку, ведення списку перегляду та налаштування таймера локального сповіщення, побудований на **Vite**, **Vanilla JavaScript (ES Modules)**, **CSS** (темна тема) та **Capacitor** (цільова платформа — Android).

## Основні можливості

- **Каталог фільмів і пошук:** перегляд розділів («Популярні фільми», «Найкращі фільми», «Скоро в прокаті»), пошук за назвою з кнопкою очищення запиту та картки фільмів із постером, роком виходу, рейтингом і детальним описом у модальному вікні.
- **Більше 20 фільмів і довантаження (endless scroll):** підтримка посторінкової пагінації (`page`) через кнопку **«Показати ще»** та автоматичне довантаження при прокручуванні списку вниз (`IntersectionObserver`).
- **Список перегляду (`@capacitor/preferences`):** додавання та видалення фільмів у розділі **«Мій список»** зі збереженням даних між перезапусками застосунку (ключ `movie_watchlist_v1`).
- **Таймер нагадування на 10 секунд (`@capacitor/local-notifications`):** у картці фільму зі списку перегляду доступна кнопка **«Нагадати переглянути (10 сек)»**, яка запитує дозвіл на сповіщення, запускає зворотний відлік та надсилає локальне сповіщення Android через 10 секунд.
- **Локальний фолбек і темна тема:** автоматичне перемикання на локальний набір даних (28 фільмів) за відсутності ключа TMDB API або проблем із мережевим з'єднанням; чиста бічна навігація без дублювання поля пошуку та збільшені картки у темній темі.

## Технологічний стек

- **Фронтенд:** Vite, Vanilla JavaScript (ES Modules), HTML5, CSS3
- **Крос-платформна оболонка:** Capacitor (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`)
- **Нативні плагіни:** `@capacitor/preferences`, `@capacitor/local-notifications`
- **Зовнішнє API:** The Movie Database (TMDB API v3) з локальним резервним набором (fallback)
- **Середовище збірки та тестування:** Node.js (LTS), npm, Android Studio, Android Emulator, Git / GitHub, Prettier

## Структура проєкту
```text
movie-library-app/
├── android/                  # Нативний проєкт Android (Gradle, MainActivity, ресурси)
│   ├── app/                  # Основний модуль Android-застосунку
│   │   ├── src/              # Вихідний код і ресурси модуля app
│   │   │   └── main/         # Основний набір ресурсів і коду Android
│   │   │       ├── assets/   # Вебчастина (public/), capacitor.config.json, плагіни
│   │   │       ├── java/     # MainActivity.java у пакеті com/student/movielibrary
│   │   │       ├── res/      # Іконки, теми, рядки та ресурси інтерфейсу Android
│   │   │       └── AndroidManifest.xml
│   │   └── build.gradle      # Налаштування збірки модуля app
│   ├── gradle/               # Gradle Wrapper
│   ├── build.gradle          # Кореневий файл збірки Gradle
│   └── variables.gradle      # Версії Android SDK та бібліотек
├── public/                   # Статичні публічні файли
├── src/                      # Вихідний код вебчастини
│   ├── api.js                # Запити до TMDB API, пагінація та локальний фолбек
│   ├── main.js               # Стан застосунку, UI, endless scroll, Preferences та LocalNotifications
│   └── styles.css            # Стилі темної теми, сітка карток, навігація та модальне вікно
├── .env.example              # Приклад змінних середовища (без ключа API)
├── .gitignore                # Виключення node_modules, dist, .env та кешів збірки
├── .prettierrc               # Налаштування форматування коду Prettier
├── index.html                # Коренева HTML-розмітка
├── capacitor.config.json     # Конфігурація Capacitor
├── package.json              # Залежності та скрипти npm
├── vite.config.js            # Конфігурація збирача Vite
└── README.md                 # Документація проєкту
```

## Запуск проекту:
```text
git clone [https://github.com/](https://github.com/)<username>/movie-library-app.git
cd movie-library-app
npm install
ENV
  VITE_TMDB_API_KEY=your_tmdb_api_v3_key
npm run dev
npm run build
npx cap sync android
npx cap open android
```
## Скріншоти застосунку
<img width="1080" height="2424" alt="Screenshot_20261215_220520" src="https://github.com/user-attachments/assets/8929d0dc-7b31-4bdd-a239-6b0ac0c0fbb5" />
<img width="1080" height="2424" alt="Screenshot_20261215_220544" src="https://github.com/user-attachments/assets/87fc993e-fe11-4e0a-bab1-d10db6086fd6" />
<img width="1080" height="2424" alt="Screenshot_20261215_220605" src="https://github.com/user-attachments/assets/902ec112-91f8-4525-9f89-595a259cecaa" />
<img width="1080" height="2424" alt="Screenshot_20261215_220717" src="https://github.com/user-attachments/assets/1bd811eb-9c02-4515-968e-e6021bcf79ed" />




