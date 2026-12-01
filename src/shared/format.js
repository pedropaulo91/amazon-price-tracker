// Formatação de valores para exibição em português do Brasil.

const LOCALE = 'pt-BR';
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const SMALLEST_SHOWN_PERCENT = 0.01;

export function formatBRL(value) {
  return value.toLocaleString(LOCALE, { style: 'currency', currency: 'BRL' });
}

/**
 * 0.1234 -> "12,3%". Abaixo de 1% usa duas casas (0.0002 -> "0,02%") para que
 * variações pequenas em produtos caros não apareçam como "0%".
 */
export function formatPercent(ratio) {
  const percent = ratio * 100;
  if (percent > 0 && percent < SMALLEST_SHOWN_PERCENT) {
    return `menos de ${SMALLEST_SHOWN_PERCENT.toLocaleString(LOCALE)}%`;
  }

  const maximumFractionDigits = percent < 1 ? 2 : 1;
  return `${percent.toLocaleString(LOCALE, { maximumFractionDigits })}%`;
}

export function formatInterval(minutes) {
  return minutes % MINUTES_PER_HOUR === 0 ? `${minutes / MINUTES_PER_HOUR} h` : `${minutes} min`;
}

export function timeAgo(timestamp, now = Date.now()) {
  if (!timestamp) return 'nunca';

  const minutes = Math.round((now - timestamp) / MS_PER_MINUTE);
  if (minutes < 1) return 'agora mesmo';
  if (minutes < MINUTES_PER_HOUR) return `há ${minutes} min`;

  const hours = Math.round(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) return `há ${hours} h`;

  return `há ${Math.round(hours / HOURS_PER_DAY)} d`;
}
