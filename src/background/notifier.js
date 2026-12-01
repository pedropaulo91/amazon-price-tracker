// Notificações de queda de preço.

import { productUrl } from '../shared/amazon.js';
import { formatBRL, formatPercent } from '../shared/format.js';

const NOTIFICATION_ICON = 'icons/icon128.png';
const DROP_NOTIFICATION_PREFIX = 'drop';
const ID_SEPARATOR = ':';

export function notifyPriceDrop(product, { from, to }) {
  const percentOff = formatPercent(1 - to / from);

  chrome.notifications.create(dropNotificationId(product.asin), {
    type: 'basic',
    iconUrl: chrome.runtime.getURL(NOTIFICATION_ICON),
    title: `Preço caiu ${percentOff}!`,
    message: `${product.title}\nDe ${formatBRL(from)} por ${formatBRL(to)}`,
    priority: 2,
  });
}

/** Ao clicar em uma notificação de queda, abre a página do produto. */
export function openProductFromNotification(notificationId) {
  const asin = asinFromDropNotificationId(notificationId);
  if (!asin) return;

  chrome.tabs.create({ url: productUrl(asin) });
  chrome.notifications.clear(notificationId);
}

// O horário torna o id único: quedas sucessivas do mesmo produto geram notificações separadas.
function dropNotificationId(asin) {
  return [DROP_NOTIFICATION_PREFIX, asin, Date.now()].join(ID_SEPARATOR);
}

function asinFromDropNotificationId(notificationId) {
  const [prefix, asin] = notificationId.split(ID_SEPARATOR);
  return prefix === DROP_NOTIFICATION_PREFIX ? asin : null;
}
