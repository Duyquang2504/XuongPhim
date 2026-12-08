"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { favoriteRecord, readFavorites } from '@/lib/movie-data.mjs';
import type { Movie } from '@/types/movie';
const KEY = 'phim-dem:favorites';
const UPDATED = 'phim-dem:favorites-updated';
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(UPDATED, listener);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(UPDATED, listener);
  };
}
function snapshot(): string {
  try { return localStorage.getItem(KEY) || '[]'; } catch { return '[]'; }
}
const serverSnapshot = () => null;
type FavoritesContext = { movies: Movie[]; ready: boolean; toggle: (movie: Movie) => void };
const Context = createContext<FavoritesContext | null>(null);
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore<string | null>(subscribe, snapshot, serverSnapshot);
  const movies: Movie[] = useMemo(() => readFavorites(raw), [raw]);
  const ready = raw !== null;
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2600);
    return () => window.clearTimeout(timer);
  }, [message]);
  const toggle = useCallback((movie: Movie) => {
    try {
      const all: Movie[] = readFavorites(localStorage.getItem(KEY));
      const exists = all.some(m => m.slug === movie.slug);
      const next = exists ? all.filter(m => m.slug !== movie.slug) : [movie, ...all];
      localStorage.setItem(KEY, JSON.stringify(next.map(favoriteRecord)));
      window.dispatchEvent(new Event(UPDATED));
      setMessage(exists ? 'Đã bỏ khỏi yêu thích' : 'Đã lưu vào phim yêu thích');
    } catch { setMessage('Không thể lưu trên trình duyệt này.'); }
  }, []);
  return (
    <Context.Provider value={{ movies, ready, toggle }}>
      {children}
      <div role="status" aria-live="polite" className={message ? 'toast' : ''}>{message}</div>
    </Context.Provider>
  );
}
export function useFavorites() {
  const context = useContext(Context);
  if (!context) throw new Error('FavoritesProvider is required');
  return context;
}
