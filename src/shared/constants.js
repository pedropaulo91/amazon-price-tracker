/** Opções de intervalo de verificação oferecidas ao usuário, em minutos. */
export const CHECK_INTERVALS_MINUTES = [15, 30, 45, 60];

export const DEFAULT_CHECK_INTERVAL_MINUTES = 60;

/** Período do alarme em segundo plano: o menor intervalo que um produto pode ter. */
export const ALARM_PERIOD_MINUTES = 15;

/** Resultado da última consulta à página de um produto. */
export const ProductStatus = Object.freeze({
  OK: 'ok',
  UNAVAILABLE: 'unavailable',
  BLOCKED: 'blocked',
  ERROR: 'error',
});

/** Mensagens enviadas do popup para o service worker. */
export const MessageType = Object.freeze({
  CHECK_NOW: 'checkNow',
});
