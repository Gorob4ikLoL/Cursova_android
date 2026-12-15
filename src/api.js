const TMDB_API_KEY = "d8bbe4c682600b2b8971b9a467f05851"; 
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const IMG_BASE_URL = "https://image.tmdb.org/t/p/w500";

const FALLBACK_MOVIES = Array.from({ length: 28 }, (_, index) => {
  const num = index + 1;
  const titles = [
    "Інтерстеллар", "Початок", "Темний лицар", "Матриця", "Дюна",
    "Бійцівський клуб", "Форрест Гамп", "Список Шиндлера", "Кримінальне чтиво", "Гладіатор",
    "Престиж", "Острів проклятих", "Відступники", "Паразити", "Той, хто біжить по лезу 2049",
    "Божевільний Макс: Дорога гніву", "Прибуття", "1917", "Оппенгеймер", "Аватар: Шлях води",
    "Титанік", "Володар перснів: Братство персня", "Зоряні війни: Нова надія", "Термінатор 2", "Чужий",
    "Сім", "Ігри розуму", "Хрещений батько"
  ];
  const title = titles[index] || `Фільм #${num}`;
  return {
    id: 1000 + num,
    title,
    release_date: `${2000 + (num % 25)}-05-${String((num % 28) + 1).padStart(2, "0")}`,
    vote_average: Number((6.8 + ((num * 3) % 28) / 10).toFixed(1)),
    overview: `Локальний опис фільму «${title}» (позиція #${num}) для демонстрації роботи каталогу, списку перегляду та сповіщень у режимі офлайн/фолбеку.`,
    poster_path: null,
    category: num % 3 === 0 ? "upcoming" : num % 2 === 0 ? "top_rated" : "popular"
  };
});

export function getPosterUrl(posterPath) {
  if (!posterPath) {
    return "https://via.placeholder.com/500x750/1f2636/9aa5b8?text=No+Poster";
  }
  if (posterPath.startsWith("http")) return posterPath;
  return `${IMG_BASE_URL}${posterPath}`;
}

function paginateFallback(items, page = 1, pageSize = 20) {
  const start = (page - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  return {
    results: slice,
    page,
    total_pages: totalPages,
    total_results: items.length
  };
}

export async function fetchMovies({ section = "popular", query = "", page = 1 } = {}) {
  const trimmedQuery = query.trim();

  // Якщо немає ключа TMDB — віддаємо локальний фолбек з пагінацією
  if (!TMDB_API_KEY) {
    let pool = FALLBACK_MOVIES;
    if (trimmedQuery) {
      const q = trimmedQuery.toLowerCase();
      pool = pool.filter((m) => m.title.toLowerCase().includes(q));
    } else if (section === "top_rated") {
      pool = [...FALLBACK_MOVIES].sort((a, b) => b.vote_average - a.vote_average);
    } else if (section === "upcoming") {
      pool = FALLBACK_MOVIES.filter((m) => m.category === "upcoming").concat(FALLBACK_MOVIES);
    }
    return paginateFallback(pool, page, 20);
  }

  try {
    const endpoint = trimmedQuery
      ? `${TMDB_BASE_URL}/search/movie?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=uk-UA&query=${encodeURIComponent(trimmedQuery)}&page=${page}`
      : `${TMDB_BASE_URL}/movie/${section}?api_key=${encodeURIComponent(TMDB_API_KEY)}&language=uk-UA&page=${page}`;

    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`TMDB HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.warn("TMDB недоступний, використовується фолбек:", error);
    const pool = trimmedQuery
      ? FALLBACK_MOVIES.filter((m) => m.title.toLowerCase().includes(trimmedQuery.toLowerCase()))
      : FALLBACK_MOVIES;
    return paginateFallback(pool, page, 20);
  }
}
