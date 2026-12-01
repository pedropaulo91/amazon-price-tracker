// Endereços da Amazon.com.br: identificação e montagem de URLs de produto.

const AMAZON_HOSTNAME = 'www.amazon.com.br';
const ASIN_IN_PATH = /\/(?:dp|gp\/product|gp\/aw\/d|product)\/([A-Z0-9]{10})(?:[/?]|$)/i;

/** Extrai o ASIN (código do produto) de uma URL da Amazon.com.br, ou null se não for um produto. */
export function asinFromUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.hostname !== AMAZON_HOSTNAME) return null;

  const match = ASIN_IN_PATH.exec(parsed.pathname);
  return match ? match[1].toUpperCase() : null;
}

export function productUrl(asin) {
  return `https://${AMAZON_HOSTNAME}/dp/${asin}`;
}
