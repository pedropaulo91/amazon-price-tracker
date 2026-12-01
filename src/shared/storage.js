// Único ponto de acesso ao chrome.storage.local. Nada sai do navegador do usuário.

const Key = Object.freeze({
  PRODUCTS: 'products', // { [asin]: product }
  CHECKING: 'checking', // há uma verificação em andamento?
});

async function read(key, fallback) {
  const stored = await chrome.storage.local.get(key);
  return stored[key] ?? fallback;
}

function write(key, value) {
  return chrome.storage.local.set({ [key]: value });
}

/** Todos os produtos monitorados, indexados por ASIN. */
export function getProducts() {
  return read(Key.PRODUCTS, {});
}

export async function saveProduct(product) {
  const products = await getProducts();
  products[product.asin] = product;
  await write(Key.PRODUCTS, products);
}

export async function removeProduct(asin) {
  const products = await getProducts();
  delete products[asin];
  await write(Key.PRODUCTS, products);
}

/**
 * Aplica `change(product)` à versão mais recente do produto e grava o resultado.
 * Retorna o produto atualizado, ou null se ele já não estiver cadastrado.
 */
export async function updateProduct(asin, change) {
  const products = await getProducts();
  const product = products[asin];
  if (!product) return null;

  change(product);
  await write(Key.PRODUCTS, products);
  return product;
}

export function isChecking() {
  return read(Key.CHECKING, false);
}

export function setChecking(checking) {
  return write(Key.CHECKING, checking);
}

export function onStorageChange(listener) {
  chrome.storage.onChanged.addListener(listener);
}
