import { Preferences } from '@capacitor/preferences';

const WATCHLIST_KEY = 'movie_watchlist_v1';

export async function loadWatchlist() {
  try {
    const { value } = await Preferences.get({ key: WATCHLIST_KEY });
    const parsed = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveWatchlist(list) {
  await Preferences.set({
    key: WATCHLIST_KEY,
    value: JSON.stringify(list),
  });
}
