import { Preferences } from "@capacitor/preferences";
import { LocalNotifications } from "@capacitor/local-notifications";
import { fetchMovies, getPosterUrl } from "./api.js";

const WATCHLIST_KEY = "movie_watchlist_v1";

const state = {
  section: "popular",
  query: "",
  page: 1,
  totalPages: 1,
  movies: [],
  watchlist: [],
  isLoading: false,
  reminderCountdown: null,
  reminderIntervalId: null,
  activeReminderMovieId: null
};

// Елементи DOM
const menuToggleBtn = document.getElementById("menuToggleBtn");
const closeDrawerBtn = document.getElementById("closeDrawerBtn");
const navDrawer = document.getElementById("navDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const navItems = Array.from(document.querySelectorAll(".nav-item"));

const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const watchlistBtn = document.getElementById("watchlistBtn");
const watchlistCountEl = document.getElementById("watchlistCount");

const sectionTitleEl = document.getElementById("sectionTitle");
const resultsCountEl = document.getElementById("resultsCount");
const moviesGridEl = document.getElementById("moviesGrid");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const scrollSentinelEl = document.getElementById("scrollSentinel");

const movieModal = document.getElementById("movieModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalBodyEl = document.getElementById("modalBody");

const SECTION_TITLES = {
  popular: "Популярні фільми",
  top_rated: "Найкращі фільми",
  upcoming: "Скоро в прокаті",
  watchlist: "Мій список"
};

// --- Робота зі списком перегляду через Capacitor Preferences ---
async function loadWatchlist() {
  try {
    const { value } = await Preferences.get({ key: WATCHLIST_KEY });
    state.watchlist = value ? JSON.parse(value) : [];
  } catch (e) {
    console.error("Помилка читання Preferences:", e);
    state.watchlist = [];
  }
  updateWatchlistBadge();
}

async function saveWatchlist() {
  try {
    await Preferences.set({
      key: WATCHLIST_KEY,
      value: JSON.stringify(state.watchlist)
    });
  } catch (e) {
    console.error("Помилка запису Preferences:", e);
  }
  updateWatchlistBadge();
}

function updateWatchlistBadge() {
  watchlistCountEl.textContent = String(state.watchlist.length);
}

function isInWatchlist(movieId) {
  return state.watchlist.some((item) => item.id === movieId);
}

async function toggleWatchlist(movie) {
  const exists = isInWatchlist(movie.id);
  if (exists) {
    state.watchlist = state.watchlist.filter((item) => item.id !== movie.id);
  } else {
    state.watchlist.push(movie);
  }
  await saveWatchlist();

  if (state.section === "watchlist") {
    const filtered = state.query.trim()
      ? state.watchlist.filter((m) =>
          m.title.toLowerCase().includes(state.query.trim().toLowerCase())
        )
      : state.watchlist;
    state.movies = [...state.watchlist];
    renderMovies(filtered, false);
  }
}

// --- Локальне сповіщення-таймер на 10 секунд ---
async function ensureNotificationPermission() {
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display === "granted") return true;

  const req = await LocalNotifications.requestPermissions();
  return req.display === "granted";
}

function clearCountdownInterval() {
  if (state.reminderIntervalId !== null) {
    clearInterval(state.reminderIntervalId);
    state.reminderIntervalId = null;
  }
}

function startUiCountdown(movieId, seconds = 10, onTick = null) {
  clearCountdownInterval();
  state.activeReminderMovieId = movieId;
  state.reminderCountdown = seconds;

  if (typeof onTick === "function") {
    onTick(state.reminderCountdown);
  }

  state.reminderIntervalId = setInterval(() => {
    state.reminderCountdown -= 1;
    if (typeof onTick === "function") {
      onTick(Math.max(0, state.reminderCountdown));
    }

    if (state.reminderCountdown <= 0) {
      clearCountdownInterval();
      state.reminderCountdown = null;
      state.activeReminderMovieId = null;
    }
  }, 1000);
}

async function scheduleWatchReminder(movie, delaySeconds = 10, onCountdownTick = null) {
  try {
    const allowed = await ensureNotificationPermission();
    if (!allowed) {
      return { ok: false, message: "Дозвіл на сповіщення не надано." };
    }

    const triggerAt = new Date(Date.now() + delaySeconds * 1000);
    // Унікальний числовий ID у межах 32-бітного int для Android LocalNotifications
    const notificationId = Number(`${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`);

    await LocalNotifications.schedule({
      notifications: [
        {
          id: notificationId,
          title: "Час переглянути фільм!",
          body: `Нагадування для «${movie.title}» (${delaySeconds} сек минуло)`,
          schedule: { at: triggerAt, allowWhileIdle: true }
        }
      ]
    });

    startUiCountdown(movie.id, delaySeconds, onCountdownTick);

    return {
      ok: true,
      message: `Таймер запущено: сповіщення прийде через ${delaySeconds} сек.`
    };
  } catch (e) {
    console.error("Помилка планування LocalNotifications:", e);
    return {
      ok: false,
      message: "Не вдалося запланувати сповіщення на пристрої."
    };
  }
}

// --- Бокова навігація (без пошуку) ---
function openDrawer() {
  navDrawer.classList.add("open");
  navDrawer.setAttribute("aria-hidden", "false");
  drawerBackdrop.hidden = false;
}

function closeDrawer() {
  navDrawer.classList.remove("open");
  navDrawer.setAttribute("aria-hidden", "true");
  drawerBackdrop.hidden = true;
}

// --- Рендер списку фільмів ---
function renderMovies(list, append = false) {
  if (!append) {
    moviesGridEl.innerHTML = "";
  }

  if (!list.length && !append) {
    const emptyText =
      state.section === "watchlist"
        ? "У твоєму списку поки немає фільмів. Додай фільм із каталогу, щоб ставити таймер перегляду."
        : "Фільмів не знайдено.";
    moviesGridEl.innerHTML = `<p style="color: var(--text-muted);">${emptyText}</p>`;
    resultsCountEl.textContent = "0";
    updateLoadMoreUi();
    return;
  }

  const fragment = document.createDocumentFragment();
  list.forEach((movie) => {
    const card = document.createElement("article");
    card.className = "movie-card";
    card.innerHTML = `
      <img
        class="movie-poster"
        src="${getPosterUrl(movie.poster_path)}"
        alt="${escapeHtml(movie.title)}"
        loading="lazy"
      />
      <div class="movie-info">
        <h3 class="movie-title">${escapeHtml(movie.title)}</h3>
        <div class="movie-meta">
          <span>${(movie.release_date || "").slice(0, 4) || "—"}</span>
          <span class="movie-rating">★ ${Number(movie.vote_average || 0).toFixed(1)}</span>
        </div>
      </div>
    `;
    card.addEventListener("click", () => openMovieModal(movie));
    fragment.appendChild(card);
  });

  moviesGridEl.appendChild(fragment);
  resultsCountEl.textContent = `${list.length} шт.`;
  updateLoadMoreUi();
}

function updateLoadMoreUi() {
  if (state.section === "watchlist") {
    loadMoreBtn.hidden = true;
    scrollSentinelEl.hidden = true;
    return;
  }

  scrollSentinelEl.hidden = false;
  const hasMore = state.page < state.totalPages;
  loadMoreBtn.hidden = !hasMore && state.movies.length > 0;
  loadMoreBtn.disabled = state.isLoading || !hasMore;
  loadMoreBtn.textContent = state.isLoading
    ? "Завантаження..."
    : hasMore
      ? "Показати ще"
      : "Усі доступні фільми завантажено";
}

async function loadCatalog({ reset = false } = {}) {
  if (state.isLoading) return;

  if (state.section === "watchlist") {
    state.movies = [...state.watchlist];
    state.page = 1;
    state.totalPages = 1;
    sectionTitleEl.textContent = state.query.trim()
      ? `Мій список: «${state.query.trim()}»`
      : SECTION_TITLES.watchlist;

    const filtered = state.query.trim()
      ? state.movies.filter((m) =>
          m.title.toLowerCase().includes(state.query.trim().toLowerCase())
        )
      : state.movies;

    renderMovies(filtered, false);
    return;
  }

  if (reset) {
    state.page = 1;
    state.totalPages = 1;
    state.movies = [];
    renderMovies([], false);
  } else if (state.page >= state.totalPages) {
    updateLoadMoreUi();
    return;
  } else {
    state.page += 1;
  }

  state.isLoading = true;
  updateLoadMoreUi();

  sectionTitleEl.textContent = state.query.trim()
    ? `Пошук: «${state.query.trim()}»`
    : SECTION_TITLES[state.section] || "Каталог";

  try {
    const data = await fetchMovies({
      section: state.section,
      query: state.query,
      page: state.page
    });

    const newResults = Array.isArray(data.results) ? data.results : [];
    state.totalPages = data.total_pages || 1;
    state.movies = reset ? newResults : [...state.movies, ...newResults];

    renderMovies(newResults, !reset);
  } catch (error) {
    console.error("Помилка завантаження каталогу:", error);
  } finally {
    state.isLoading = false;
    updateLoadMoreUi();
  }
}

// --- Модальне вікно ---
function openMovieModal(movie) {
  const inList = isInWatchlist(movie.id);
  const showRemindButton = state.section === "watchlist" || inList;
  const isCountingDownForThisMovie =
    state.activeReminderMovieId === movie.id && state.reminderCountdown !== null;

  modalBodyEl.innerHTML = `
    <img class="modal-poster" src="${getPosterUrl(movie.poster_path)}" alt="${escapeHtml(movie.title)}" />
    <h2 style="margin: 0 0 8px;">${escapeHtml(movie.title)}</h2>
    <p style="margin: 0 0 12px; color: var(--text-muted);">
      Рік: ${(movie.release_date || "—").slice(0, 4)} • Рейтинг: ★ ${Number(movie.vote_average || 0).toFixed(1)}
    </p>
    <p style="margin: 0; line-height: 1.5;">${escapeHtml(movie.overview || "Опис відсутній.")}</p>
    <div class="modal-actions">
      <button id="toggleWatchlistModalBtn" class="ghost-btn" type="button">
        ${inList ? "Прибрати зі списку" : "Додати до списку"}
      </button>
      ${
        showRemindButton
          ? `<button id="remindWatchBtn" class="load-more-btn" type="button">
               ${
                 isCountingDownForThisMovie
                   ? `Нагадування через ${state.reminderCountdown} сек...`
                   : "Нагадати переглянути (10 сек)"
               }
             </button>`
          : ""
      }
    </div>
    <p id="reminderStatusText" style="margin: 10px 0 0; font-size: 0.9rem; color: var(--text-muted);"></p>
  `;
  movieModal.hidden = false;

  document.getElementById("toggleWatchlistModalBtn").addEventListener("click", async () => {
    await toggleWatchlist(movie);
    openMovieModal(movie);
  });

  const remindBtn = document.getElementById("remindWatchBtn");
  const statusTextEl = document.getElementById("reminderStatusText");

  if (remindBtn) {
    remindBtn.addEventListener("click", async () => {
      remindBtn.disabled = true;
      const result = await scheduleWatchReminder(movie, 10, (secLeft) => {
        const currentBtn = document.getElementById("remindWatchBtn");
        const currentStatus = document.getElementById("reminderStatusText");
        if (!currentBtn) return;

        if (secLeft > 0) {
          currentBtn.disabled = true;
          currentBtn.textContent = `Нагадування через ${secLeft} сек...`;
          if (currentStatus) {
            currentStatus.textContent = `Таймер активний: залишилось ${secLeft} сек.`;
          }
        } else {
          currentBtn.disabled = false;
          currentBtn.textContent = "Нагадати переглянути (10 сек)";
          if (currentStatus) {
            currentStatus.textContent = "Сповіщення відправлено!";
          }
        }
      });

      if (statusTextEl) {
        statusTextEl.textContent = result.message;
      }
      if (!result.ok) {
        remindBtn.disabled = false;
      }
    });
  }
}

function closeMovieModal() {
  movieModal.hidden = true;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// --- Події та endless scroll ---
menuToggleBtn.addEventListener("click", openDrawer);
closeDrawerBtn.addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", closeDrawer);

navItems.forEach((btn) => {
  btn.addEventListener("click", async () => {
    navItems.forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    state.section = btn.dataset.section || "popular";
    closeDrawer();
    await loadCatalog({ reset: true });
  });
});

watchlistBtn.addEventListener("click", async () => {
  navItems.forEach((el) => el.classList.toggle("active", el.dataset.section === "watchlist"));
  state.section = "watchlist";
  await loadCatalog({ reset: true });
});

let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    state.query = searchInput.value;
    await loadCatalog({ reset: true });
  }, 300);
});

clearSearchBtn.addEventListener("click", async () => {
  searchInput.value = "";
  state.query = "";
  await loadCatalog({ reset: true });
});

loadMoreBtn.addEventListener("click", async () => {
  await loadCatalog({ reset: false });
});

closeModalBtn.addEventListener("click", closeMovieModal);
movieModal.addEventListener("click", (e) => {
  if (e.target === movieModal) closeMovieModal();
});

// Автодовантаження при прокрутці до низу списку (endless scroll)
const observer = new IntersectionObserver(
  async (entries) => {
    const entry = entries[0];
    if (
      entry &&
      entry.isIntersecting &&
      !state.isLoading &&
      state.section !== "watchlist" &&
      state.page < state.totalPages
    ) {
      await loadCatalog({ reset: false });
    }
  },
  { rootMargin: "120px" }
);

observer.observe(scrollSentinelEl);

// Старт
(async function init() {
  await loadWatchlist();
  await loadCatalog({ reset: true });
})();
