// Leitura do preço a partir do HTML de uma página de produto da Amazon.com.br.
// Trabalha só com texto/regex porque o service worker não tem DOMParser, e o
// mesmo código precisa rodar no popup (ao cadastrar) e em segundo plano.

/** Blocos onde o preço principal costuma aparecer, em ordem de preferência. */
const PRICE_REGION_IDS = [
  'corePriceDisplay_desktop_feature_div',
  'corePriceDisplay_mobile_feature_div',
  'corePrice_desktop',
  'corePrice_feature_div',
  'apex_desktop',
  'tmmSwatches', // livros
  'buybox',
];

const PRICE_TO_PAY_MARKER = /class="[^"]*priceToPay/i;
const PRICE_TO_PAY_SEARCH_LENGTH = 2000;
const REGION_SEARCH_LENGTH = 8000;

// A Amazon escreve o preço em dois formatos: inteiro ("R$ 1.234,56") ou separado em reais e centavos.
const FULL_PRICE = /class="[^"]*a-offscreen[^"]*"[^>]*>\s*R\$(?:&nbsp;|\s)*(\d[\d.]*,\d{2})/;
const SPLIT_PRICE =
  /a-price-whole"[^>]*>\s*(\d[\d.]*)(?:<span[^>]*>[^<]*<\/span>)?\s*<\/span>\s*<span[^>]*a-price-fraction"[^>]*>\s*(\d{2})/;

const HIDDEN_PRICE_FIELD = /id="twister-plus-price-data-price"[^>]*value="([\d.]+)"/;
const EMBEDDED_PRICE_AMOUNT = /"priceAmount"\s*:\s*([\d.]+)/;

const PRODUCT_TITLE_MARKER = 'id="productTitle"';
const PRODUCT_PAGE_MARKER = 'id="dp"';
const ROBOT_CHECK_MARKER = /validateCaptcha|opfcaptcha|api-services-support@amazon/i;

/** Retorna o preço atual do produto ou null se a página não exibir preço. */
export function extractPrice(html) {
  return priceMarkedAsToPay(html) ?? priceInKnownRegions(html) ?? priceInEmbeddedData(html);
}

/** A Amazon respondeu com uma verificação anti-robô em vez da página do produto? */
export function isBlockedPage(html) {
  return !html.includes(PRODUCT_TITLE_MARKER) && ROBOT_CHECK_MARKER.test(html);
}

export function isProductPage(html) {
  return html.includes(PRODUCT_TITLE_MARKER) || html.includes(PRODUCT_PAGE_MARKER);
}

function priceMarkedAsToPay(html) {
  const start = html.search(PRICE_TO_PAY_MARKER);
  if (start === -1) return null;
  return firstPriceIn(html.slice(start, start + PRICE_TO_PAY_SEARCH_LENGTH));
}

function priceInKnownRegions(html) {
  for (const id of PRICE_REGION_IDS) {
    const start = html.indexOf(`id="${id}"`);
    if (start === -1) continue;

    const price = firstPriceIn(html.slice(start, start + REGION_SEARCH_LENGTH));
    if (price !== null) return price;
  }
  return null;
}

function priceInEmbeddedData(html) {
  for (const pattern of [HIDDEN_PRICE_FIELD, EMBEDDED_PRICE_AMOUNT]) {
    const match = pattern.exec(html);
    const price = match ? toValidPrice(Number(match[1])) : null;
    if (price !== null) return price;
  }
  return null;
}

/** Primeiro preço que aparece no trecho, em qualquer um dos dois formatos. */
function firstPriceIn(htmlFragment) {
  const full = FULL_PRICE.exec(htmlFragment);
  const split = SPLIT_PRICE.exec(htmlFragment);

  const fullComesFirst = full && (!split || full.index < split.index);
  if (fullComesFirst) return parseBrazilianNumber(full[1]);
  if (split) return parseBrazilianNumber(`${split[1]},${split[2]}`);
  return null;
}

/** "1.234,56" -> 1234.56 */
function parseBrazilianNumber(text) {
  return toValidPrice(Number(text.replace(/\./g, '').replace(',', '.')));
}

function toValidPrice(value) {
  return Number.isFinite(value) && value > 0 ? value : null;
}
