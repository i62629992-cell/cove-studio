import { readJson } from './net.js';

const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Время в мире считает мод. Лаунчер только показывает: сегодня, за последние 7 дней и всего, в секундах. */
export async function loadPlaytime(paths, now = new Date()) {
  const raw = await readJson(paths.playtime);
  const days = raw?.days && typeof raw.days === 'object' ? raw.days : {};
  const of = (back) => {
    const v = days[localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back))];
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  return { today: of(0), week: Array.from({ length: 7 }, (_, i) => of(i)).reduce((a, b) => a + b), total: Number.isFinite(raw?.total) ? raw.total : 0 };
}
