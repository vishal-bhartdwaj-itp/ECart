export function hashCart(lines) {
  const normalized = [...lines]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((line) => `${line.id}:${line.quantity}:${line.snapshotPrice}`)
    .join('|')

  let hash = 0
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash << 5) - hash + normalized.charCodeAt(i)
    hash |= 0
  }
  return String(hash)
}

export function totalsFromCart(lines) {
  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0)
  const totalAmount = lines.reduce((sum, line) => sum + line.quantity * line.snapshotPrice, 0)
  return { totalItems, totalAmount }
}

export function buildScaledProducts(rawProducts, target = 600) {
  if (!rawProducts.length) return []
  const scaled = []
  let index = 0
  while (scaled.length < target) {
    const product = rawProducts[index % rawProducts.length]
    const multiplier = Math.floor(index / rawProducts.length) + 1
    scaled.push({
      ...product,
      id: `${product.id}-${multiplier}`,
      baseId: product.id,
      price: Number((product.price + multiplier * 0.07).toFixed(2)),
      title: `${product.title} #${multiplier}`,
    })
    index += 1
  }
  return scaled
}

export function randomDelay(min = 500, max = 1500) {
  const ms = Math.floor(Math.random() * (max - min + 1)) + min
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
