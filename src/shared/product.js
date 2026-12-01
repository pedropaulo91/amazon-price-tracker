// Regras de negócio de um produto monitorado. Funções puras, sem acesso às APIs do navegador.

import { ALARM_PERIOD_MINUTES, DEFAULT_CHECK_INTERVAL_MINUTES, ProductStatus } from './constants.js';

const MS_PER_MINUTE = 60_000;
const MAX_HISTORY_ENTRIES = 100;
const PRICE_TOLERANCE = 0.005; // diferenças menores que meio centavo são ruído de ponto flutuante

// Variações menores que R$ 1,00 em relação ao preço anterior (ex.: centavos) são
// registradas, mas não geram nem removem o aviso de queda.
const MIN_SIGNIFICANT_CHANGE_BRL = 1;

// O horário da última verificação é gravado um pouco depois do disparo do alarme;
// meio período de folga evita que o produto "perca" o disparo seguinte.
const DUE_TOLERANCE_MINUTES = ALARM_PERIOD_MINUTES / 2;

export function createProduct({ asin, title, image, price }, now = Date.now()) {
  return {
    asin,
    title,
    image,
    initialPrice: price,
    lastPrice: price,
    lowestPrice: price,
    addedAt: now,
    lastChecked: now,
    interval: DEFAULT_CHECK_INTERVAL_MINUTES,
    status: ProductStatus.OK,
    history: [{ t: now, price }],
  };
}

export function checkIntervalOf(product) {
  return product.interval || DEFAULT_CHECK_INTERVAL_MINUTES;
}

export function isDueForCheck(product, now = Date.now()) {
  const elapsedMinutes = (now - (product.lastChecked || 0)) / MS_PER_MINUTE;
  return elapsedMinutes >= checkIntervalOf(product) - DUE_TOLERANCE_MINUTES;
}

/**
 * Registra no produto o resultado de uma consulta ({ status, price? }).
 * Retorna { from, to } se o preço caiu desde a consulta anterior, ou null.
 */
export function recordCheckResult(product, result, now = Date.now()) {
  product.status = result.status;
  product.lastChecked = now;

  if (result.status !== ProductStatus.OK) return null;
  return recordPrice(product, result.price, now);
}

/** Variação do preço atual em relação ao do cadastro (ex.: -0.1 = caiu 10%), ou null se desprezível. */
export function changeSinceAdded(product) {
  if (product.lastPrice == null || product.initialPrice == null) return null;

  const change = product.lastPrice / product.initialPrice - 1;
  return Math.abs(change) >= 0.001 ? change : null;
}

function recordPrice(product, price, now) {
  const previousPrice = product.lastPrice;
  product.lastPrice = price;
  product.lowestPrice = Math.min(product.lowestPrice ?? price, price);

  const isFirstPrice = previousPrice == null;
  if (isFirstPrice || Math.abs(price - previousPrice) >= PRICE_TOLERANCE) {
    appendToHistory(product, price, now);
  }

  const significantChange = MIN_SIGNIFICANT_CHANGE_BRL - PRICE_TOLERANCE;
  const dropped = !isFirstPrice && previousPrice - price >= significantChange;
  const rose = !isFirstPrice && price - previousPrice >= significantChange;

  if (dropped) {
    product.priceDrop = { from: previousPrice, to: price, at: now };
  } else if (rose) {
    clearPriceDrop(product); // o aviso de queda deixou de valer
  }

  return dropped ? { from: previousPrice, to: price } : null;
}

/** O produto está com um aviso de queda de preço em destaque? */
export function hasPriceDrop(product) {
  return Boolean(product.priceDrop);
}

/** Remove o aviso de queda de preço (o preço voltou a subir ou o usuário dispensou o aviso). */
export function clearPriceDrop(product) {
  delete product.priceDrop;
}

function appendToHistory(product, price, now) {
  product.history = [...(product.history || []), { t: now, price }].slice(-MAX_HISTORY_ENTRIES);
}
