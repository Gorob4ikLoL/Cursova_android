// За бажанням встав сюди свій ключ v3 з https://developer.themoviedb.org/
const TMDB_API_KEY = 'd8bbe4c682600b2b8971b9a467f05851';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMG_URL = 'https://image.tmdb.org/t/p/w342';

const FALLBACK_MOVIES = [
  {
    id: 101,
    title: 'Початок',
    year: 2010,
    rating: 8.8,
    genres: ['Фантастика', 'Трилер'],
    actors: ['Леонардо Ді Капріо', 'Том Гарді', 'Кілліан Мерфі'],
    poster: 'https://image.tmdb.org/t/p/w342/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    overview:
      'Злодій, який проникає у сни людей, отримує завдання впровадити ідею в підсвідомість цілі.',
  },
  {
    id: 102,
    title: 'Інтерстеллар',
    year: 2014,
    rating: 8.7,
    genres: ['Фантастика', 'Драма', 'Пригоди'],
    actors: ['Метью Макконахі', 'Енн Гетевей', 'Джессіка Честейн'],
    poster: 'https://image.tmdb.org/t/p/w342/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    overview:
      'Група дослідників вирушає крізь червоточину в космосі, щоб знайти новий дім для людства.',
  },
  {
    id: 103,
    title: 'Втеча з Шоушенка',
    year: 1994,
    rating: 9.3,
    genres: ['Драма'],
    actors: ['Тім Роббінс', 'Морган Фрімен'],
    poster: 'https://image.tmdb.org/t/p/w342/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg',
    overview:
      'Історія багаторічної дружби ув’язнених і тихої надії, яка допомагає вистояти в найважчих умовах.',
  },
  {
    id: 104,
    title: 'Дюна: Частина друга',
    year: 2024,
    rating: 8.5,
    widgets: true,
    genres: ['Фантастика', 'Пригоди', 'Драма'],
    actors: ['Тімоті Шаламе', 'Зендея', 'Ребекка Фергюсон'],
    poster: 'https://image.tmdb.org/t/p/w342/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    overview:
      'Пол Атрід об’єднується з фріменами пустельної планети Арракіс, щоб дати відсіч ворогам.',
  },
  {
    id: 105,
    title: 'Джентльмени',
    year: 2019,
    rating: 7.8,
    genres: ['Комедія', 'Трилер'],
    actors: ['Метью Макконахі', 'Чарлі Ганнем', 'Г’ю Ґрант'],
    poster: 'https://image.tmdb.org/t/p/w342/jtrhOR6UyyFFKHuWJOwSWvHaoRI.jpg',
    overview:
      'Досвідчений бізнесмен вирішує продати свій прибутковий бізнес, що запускає ланцюг інтриг.',
  },
];

const GENRE_MAP = {
  28: 'Пригоди',
  12: 'Пригоди',
  35: 'Комедія',
  18: 'Драма',
  53: 'Трилер',
  878: 'Фантастика',
};

export async function fetchRecommendedMovies() {
  if (!TMDB_API_KEY) {
    return FALLBACK_MOVIES;
  }

  try {
    const res = await fetch(
      `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=uk-UA&page=1`
    );
    if (!res.ok) throw new Error('TMDB error');
    const data = await res.json();

    const mapped = (data.results || []).slice(0, 20).map((m) => ({
      id: m.id,
      title: m.title || m.original_title,
      year: (m.release_date || '').slice(0, 4) || '—',
      rating: m.vote_average ? Number(m.vote_average.toFixed(1)) : 0,
      genres: (m.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean),
      actors: [],
      poster: m.poster_path ? `${TMDB_IMG_URL}${m.poster_path}` : '',
      overview: m.overview || 'Опис відсутній.',
    }));

    return mapped.length ? mapped : FALLBACK_MOVIES;
  } catch {
    return FALLBACK_MOVIES;
  }
}

export async function getMovieDetails(movie) {
  if (!TMDB_API_KEY || !movie.id || movie.actors?.length) {
    return movie;
  }

  try {
    const res = await fetch(
      `${TMDB_BASE_URL}/movie/${movie.id}/credits?api_key=${TMDB_API_KEY}&language=uk-UA`
    );
    if (!res.ok) return movie;
    const credits = await res.json();
    const actors = (credits.cast || []).slice(0, 5).map((person) => person.name);
    return { ...movie, actors };
  } catch {
    return movie;
  }
}
