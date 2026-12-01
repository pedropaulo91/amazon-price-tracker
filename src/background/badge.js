// Contador sobre o ícone da extensão: quantos produtos estão com aviso de queda de preço.

import { hasPriceDrop } from '../shared/product.js';
import { getProducts } from '../shared/storage.js';

const DROP_BADGE_COLOR = '#1a8f3c';

/** Recalcula o contador a partir dos produtos armazenados; sem quedas, o ícone fica sem contador. */
export async function refreshDropBadge() {
  const products = Object.values(await getProducts());
  const dropCount = products.filter(hasPriceDrop).length;

  chrome.action.setBadgeBackgroundColor({ color: DROP_BADGE_COLOR });
  chrome.action.setBadgeText({ text: dropCount > 0 ? String(dropCount) : '' });
}
