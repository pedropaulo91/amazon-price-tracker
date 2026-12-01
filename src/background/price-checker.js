// Consulta as páginas dos produtos monitorados e registra os preços encontrados.

import { ProductStatus } from '../shared/constants.js';
import { productUrl } from '../shared/amazon.js';
import { extractPrice, isBlockedPage, isProductPage } from '../shared/price-parser.js';
import { isDueForCheck, recordCheckResult } from '../shared/product.js';
import { getProducts, setChecking, updateProduct } from '../shared/storage.js';
import { notifyPriceDrop } from './notifier.js';

const DELAY_BETWEEN_PRODUCTS_MS = 3000; // evita rajadas de requisições à Amazon

let checkInProgress = null;

/**
 * Verifica os preços dos produtos monitorados.
 * Com `onlyDue`, apenas os produtos cujo intervalo de verificação já venceu.
 * Se já houver uma verificação em andamento, aguarda a conclusão dela.
 */
export function checkPrices({ onlyDue = false } = {}) {
  checkInProgress ??= runCheck(onlyDue).finally(() => {
    checkInProgress = null;
  });
  return checkInProgress;
}

async function runCheck(onlyDue) {
  const asins = await selectAsinsToCheck(onlyDue);
  if (asins.length === 0) return;

  await setChecking(true);
  try {
    for (const [index, asin] of asins.entries()) {
      if (index > 0) await wait(DELAY_BETWEEN_PRODUCTS_MS);
      await checkProduct(asin);
    }
  } finally {
    await setChecking(false);
  }
}

async function selectAsinsToCheck(onlyDue) {
  const products = Object.values(await getProducts());
  const now = Date.now();
  return products.filter((product) => !onlyDue || isDueForCheck(product, now)).map((product) => product.asin);
}

async function checkProduct(asin) {
  const result = await fetchCurrentPrice(asin);

  let priceDrop = null;
  const product = await updateProduct(asin, (current) => {
    priceDrop = recordCheckResult(current, result);
  });

  if (product && priceDrop) notifyPriceDrop(product, priceDrop);
}

/** Retorna { status } e, quando o status é OK, também { price }. */
async function fetchCurrentPrice(asin) {
  let html;
  try {
    html = await fetchProductPage(asin);
  } catch {
    return { status: ProductStatus.ERROR };
  }

  if (isBlockedPage(html)) return { status: ProductStatus.BLOCKED };
  if (!isProductPage(html)) return { status: ProductStatus.ERROR };

  const price = extractPrice(html);
  return price === null ? { status: ProductStatus.UNAVAILABLE } : { status: ProductStatus.OK, price };
}

async function fetchProductPage(asin) {
  const response = await fetch(`${productUrl(asin)}?th=1&psc=1`, { credentials: 'include', cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
