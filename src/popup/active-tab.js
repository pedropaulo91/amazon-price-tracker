// Leitura do produto exibido na aba ativa do navegador.

import { asinFromUrl } from '../shared/amazon.js';
import { extractPrice } from '../shared/price-parser.js';

/** Retorna { tabId, asin } se a aba ativa exibir um produto da Amazon.com.br, ou null. */
export async function findActiveProductTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const asin = tab?.url ? asinFromUrl(tab.url) : null;
  return asin ? { tabId: tab.id, asin } : null;
}

/** Retorna { title, image, price } do produto aberto na aba; `price` é null se a página não exibir preço. */
export async function readProductFromTab(tabId) {
  const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId }, func: collectPageData });

  return {
    title: page.title,
    image: page.imageUrl.startsWith('https://') ? page.imageUrl : '',
    price: extractPrice(page.html),
  };
}

// Executada dentro da página da Amazon: precisa ser autossuficiente (sem usar nada deste módulo).
function collectPageData() {
  const image = document.querySelector('#landingImage, #imgBlkFront, #ebooksImgBlkFront, #main-image');
  return {
    title: document.getElementById('productTitle')?.textContent.trim() || document.title,
    imageUrl: image?.src || '',
    html: document.documentElement.outerHTML,
  };
}
