export const CITIES = { Алматы: 1.5, Астана: 1.2, Шымкент: .75, Караганда: .5 };
export const GOODS = { Кофе: [5200, 3100, 9], Чай: [2600, 1100, 7], Десерты: [1900, 1050, 12], Посуда: [8400, 5600, 2.2], Подарки: [12500, 7300, 1.1] };
export const SCHEMA = 'create table sales (day text, city text, category text, units integer, revenue integer, cost integer)';

/** 365 дней × 4 города × 5 товаров. Зерно постоянное, поэтому цифры всегда одинаковые. */
export function* rows() {
  let seed = 20250101;
  const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let d = 0; d < 365; d++) {
    const date = new Date(Date.UTC(2025, 0, 1 + d)), month = date.getUTCMonth(), weekend = [0, 6].includes(date.getUTCDay());
    for (const [city, size] of Object.entries(CITIES)) for (const [name, [price, cost, base]] of Object.entries(GOODS)) {
      const gift = name === 'Подарки' && [1, 2, 11].includes(month) ? 2.6 : 1;
      const season = name === 'Кофе' || name === 'Чай' ? 1 + .25 * Math.cos(month / 12 * 2 * Math.PI) : 1;
      const units = Math.round(base * size * gift * season * (weekend ? 1.35 : 1) * (1 + d / 1400) * (.6 + random() * .8));
      yield [date.toISOString().slice(0, 10), city, name, units, units * price, units * cost];
    }
  }
}

const quote = v => `'${v.replaceAll("'", "''")}'`;
function where(filters, skip) {
  const parts = Object.entries(filters).filter(([k, v]) => v && k !== skip).map(([k, v]) => `${k} = ${quote(v)}`);
  return parts.length ? `\nwhere ${parts.join(' and ')}` : '';
}
const by = field => f => `select ${field}, sum(revenue) as revenue\nfrom sales${where(f, field)}\ngroup by ${field}\norder by revenue desc`;
/** Каждый график строится этим же текстом, который видит читатель. */
export const QUERIES = {
  kpi: f => `select sum(revenue) as revenue,
       sum(revenue - cost) as profit,
       sum(units) as units,
       round(100.0 * sum(revenue - cost) / sum(revenue), 1) as margin
from sales${where(f)}`,
  months: f => `select strftime('%m', day) as month, sum(revenue) as revenue\nfrom sales${where(f)}\ngroup by month\norder by month`,
  city: by('city'),
  category: by('category'),
};
export const EXAMPLES = {
  margin: `select category,
       sum(revenue - cost) as profit,
       round(100.0 * sum(revenue - cost) / sum(revenue), 1) as margin_pct
from sales
group by category
order by margin_pct desc`,
  growth: `with m as (
  select strftime('%Y-%m', day) as month, sum(revenue) as revenue
  from sales
  group by month
)
select month, revenue,
       round(100.0 * revenue / lag(revenue) over (order by month) - 100, 1) as growth_pct
from m`,
};
