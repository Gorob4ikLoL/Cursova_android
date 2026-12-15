import './styles.css';
import { LocalNotifications } from '@capacitor/local-notifications';
import { fetchRecommendedMovies, getMovieDetails } from './api.js';
import { loadWatchlist, saveWatchlist } from './storage.js';

const state = {
  movies: [],
  watchlist: [],
  currentView: 'discover', // 'discover' | 'watchlist'
  searchQuery: '',
  genre: '',
  actorQuery: '',
};

const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const sideDrawer = document.getElementById('side-drawer');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const genreSelect = document.getElementById('genre-select');
const actorInput = document.getElementById('actor-input');
const moviesListEl = document.getElementById('movies-list');
const sectionTitleEl = document.getElementById('section-title');
const resultsCountEl = document.getElementById('results-count');
const watchlistBadgeEl = document.getElementById('watchlist-badge');
const modalEl = document.getElementById('movie-modal');
const modalBodyEl = document.getElementById('modal-body');
const closeModalBtn = document.getElementById('close-modal-btn');

function openDrawer() {
  sideDrawer.classList.remove('hidden');
  drawerBackdrop.classList.remove('hidden');
}

function closeDrawer() {
  sideDrawer.classList.add('hidden');
  drawerBackdrop.classList.add('hidden');
}

function getFilteredMovies() {
  const source = state.currentView === 'watchlist' ? state.watchlist : state.movies;
  const q = state.searchQuery.trim().toLowerCase();
  const g = state.genre.trim().toLowerCase();
  const a = state.actorQuery.trim().toLowerCase();

  return source.filter((movie) => {
    const titleMatch = !q || (movie.title || '').toLowerCase().includes(q);
    const genreMatch =
      !g ||
      (movie.genres || []).some((item) => item.toLowerCase().includes(g)) ||
      (movie.title || '').toLowerCase().includes(q);
    const actorMatch =
      !a || (movie.actors || []).some((item) => item.toLowerCase().includes(a));

    const searchInAny =
      !q ||
      (movie.title || '').toLowerCase().includes(q) ||
      (movie.genres || []).some((item) => item.toLowerCase().includes(q)) ||
      (movie.actors || []).some((item) => item.toLowerCase().includes(q));

    return searchInAny && (titleMatch || genreMatch || actorMatch) && genreMatch && actorMatch;
  });
}

function renderList() {
  const items = getFilteredMovies();

  sectionTitleEl.textContent =
    state.currentView === 'watchlist' ? 'До перегляду' : 'Можуть сподобатися';
  resultsCountEl.textContent = `${items.length}`;
  watchlistBadgeEl.textContent = `${state.watchlist.length}`;

  if (items.length === 0) {
    moviesListEl.innerHTML = `<p class="muted">Нічого не знайдено.</p>`;
    return;
  }

  moviesListEl.innerHTML = items
    .map(
      (movie) => `
      <article class="movie-card" data-id="${movie.id}">
        <img
          class="movie-poster"
          src="${movie.poster || ''}"
          alt="${movie.title}"
          onerror="this.style.visibility='hidden'"
        />
        <div class="movie-info">
          <div>
            <div class="movie-title-row">
              <h3 class="movie-title">${movie.title}</h3>
              <span class="movie-rating">★ ${movie.rating || '—'}</span>
            </div>
            <p class="movie-meta">
              ${movie.year || '—'}${(movie.genres || []).length ? ` · ${movie.genres.join(', ')}` : ''}
            </p>
          </div>
          <p class="movie-actors">
            ${(movie.actors || []).length ? `Актори: ${movie.actors.join(', ')}` : ''}
          </p>
        </div>
      </article>
    `
    )
    .join('');

  moviesListEl.querySelectorAll('.movie-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = Number(card.dataset.id);
      const found =
        state.movies.find((m) => m.id === id) ||
        state.watchlist.find((m) => m.id === id);
      if (found) openMovieModal(found);
    });
  });
}

async function scheduleMovieReminder(movie) {
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Math.random() * 100000),
          title: 'Не забудьте переглянути фільм',
          body: `«${movie.title}» чекає у вашому списку бажаного.`,
          schedule: { at: new Date(Date.now() + 10_000) },
        },
      ],
    });
  } catch {
    // У веб-середовищі сповіщення можуть бути недоступні
  }
}

async function openMovieModal(movie) {
  const fullMovie = await getMovieDetails(movie);
  const inWatchlist = state.watchlist.some((item) => item.id === fullMovie.id);

  modalBodyEl.innerHTML = `
    <div class="detail-top">
      <img
        class="detail-poster"
        src="${fullMovie.poster || ''}"
        alt="${fullMovie.title}"
        onerror="this.style.visibility='hidden'"
      />
      <div>
        <h2>${fullMovie.title}</h2>
        <p class="movie-meta">Рік: ${fullMovie.year || '—'} · Рейтинг: ★ ${fullMovie.rating || '—'}</p>
        <p class="movie-meta">Жанри: ${(fullMovie.genres || []).join(', ') || '—'}</p>
        <p class="movie-meta">Актори: ${(fullMovie.actors || []).join(', ') || '—'}</p>
      </div>
    </div>
    <p class="detail-overview">${fullMovie.overview}</p>
    <button id="toggle-watchlist-btn" class="btn btn-primary">
      ${inWatchlist ? 'Прибрати зі списку «До перегляду»' : '+ Додати до списку «До перегляду»'}
    </button>
    <button id="remind-btn" class="btn btn-secondary">
      Нагадати через 10 сек (сповіщення)
    </button>
  `;

  modalEl.classList.remove('hidden');

  document.getElementById('toggle-watchlist-btn').addEventListener('click', async () => {
    const exists = state.watchlist.some((item) => item.id === fullMovie.id);
    state.watchlist = exists
      ? state.watchlist.filter((item) => item.id !== fullMovie.id)
      : [...state.watchlist, fullMovie];

    await saveWatchlist(state.watchlist);
    renderList();
    modalEl.classList.add('hidden');
  });

  document.getElementById('remind-btn').addEventListener('click', async () => {
    await scheduleMovieReminder(fullMovie);
  });
}

// Події інтерфейсу
searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
  renderList();
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  state.searchQuery = '';
  clearSearchBtn.classList.add('hidden');
  renderList();
});

menuToggleBtn.addEventListener('click', openDrawer);
closeDrawerBtn.addEventListener('click', closeDrawer);
drawerBackdrop.addEventListener('click', closeDrawer);

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentView = btn.dataset.view;
    closeDrawer();
    renderList();
  });
});

genreSelect.addEventListener('change', (e) => {
  state.genre = e.target.value;
  renderList();
});

actorInput.addEventListener('input', (e) => {
  state.actorQuery = e.target.value;
  renderList();
});

closeModalBtn.addEventListener('click', () => modalEl.classList.add('hidden'));
modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) modalEl.classList.add('hidden');
});

async function init() {
  state.watchlist = await loadWatchlist();
  state.movies = await fetchRecommendedMovies();
  renderList();
}

init();
