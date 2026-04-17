const PREFIX = 'intern-assessment'

export const storageKeys = {
  APP: `${PREFIX}:state`,
  CART_VERSION: `${PREFIX}:cart-version`,
  CART_CHECKSUM: `${PREFIX}:cart-checksum`,
  IDEMPOTENCY: `${PREFIX}:last-idempotency`,
}

export function loadState() {
  try {
    const raw = localStorage.getItem(storageKeys.APP)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function saveState(value) {
  localStorage.setItem(storageKeys.APP, JSON.stringify(value))
}
