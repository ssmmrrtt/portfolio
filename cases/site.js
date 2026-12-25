export const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₸';
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
export const dayName = day => new Date(day + 'T12:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
