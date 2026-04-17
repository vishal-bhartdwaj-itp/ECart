import { memo, useMemo, useState } from 'react'

const ITEM_HEIGHT = 164
const VIEWPORT_HEIGHT = 560
const OVERSCAN = 5

function ProductList({ items, onAdd }) {
  const [scrollTop, setScrollTop] = useState(0)

  const range = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - OVERSCAN)
    const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ITEM_HEIGHT) + OVERSCAN * 2
    const endIndex = Math.min(items.length, startIndex + visibleCount)
    return { startIndex, endIndex }
  }, [items.length, scrollTop])

  const visibleItems = items.slice(range.startIndex, range.endIndex)
  const topSpace = range.startIndex * ITEM_HEIGHT
  const bottomSpace = (items.length - range.endIndex) * ITEM_HEIGHT

  return (
    <div className="virtual-list" onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}>
      <div style={{ height: topSpace }} />
      {visibleItems.map((product) => (
        <ProductRow key={product.id} product={product} onAdd={onAdd} />
      ))}
      <div style={{ height: bottomSpace }} />
    </div>
  )
}

const ProductRow = memo(function ProductRow({ product, onAdd }) {
  return (
    <article className="product-card">
      <img src={product.image} alt={product.title} className="product-image" loading="lazy" />
      <div>
        <h3>{product.title}</h3>
        <p className="muted">{product.category}</p>
        <strong>${product.price.toFixed(2)}</strong>
      </div>
      <button type="button" onClick={() => onAdd(product)}>
        Add to cart
      </button>
    </article>
  )
})

export default ProductList
