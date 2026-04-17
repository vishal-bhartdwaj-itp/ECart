import { useEffect, useMemo, useState } from 'react'
import ProductList from '../components/ProductList'
import { useStore } from '../context/useStore'

function useDebouncedValue(value, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

function HomePage() {
  const { state, actions } = useStore()
  const query = useDebouncedValue(state.filters.query)

  const products = useMemo(() => {
    let list = state.products

    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter((item) => item.title.toLowerCase().includes(q))
    }

    if (state.filters.category !== 'all') {
      list = list.filter((item) => item.category === state.filters.category)
    }

    if (state.filters.minPrice !== '') {
      list = list.filter((item) => item.price >= Number(state.filters.minPrice))
    }

    if (state.filters.maxPrice !== '') {
      list = list.filter((item) => item.price <= Number(state.filters.maxPrice))
    }

    const sorted = [...list]
    const [field, dir] = state.filters.sortBy.split('-')

    sorted.sort((a, b) => {
      if (field === 'price') return dir === 'asc' ? a.price - b.price : b.price - a.price
      return dir === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
    })

    return sorted
  }, [query, state.filters, state.products])

  return (
    <section>
      <div className="panel-grid">
        <label>
          Min price
          <input
            type="number"
            value={state.filters.minPrice}
            onChange={(event) => actions.setFilter('minPrice', event.target.value)}
          />
        </label>
        <label>
          Max price
          <input
            type="number"
            value={state.filters.maxPrice}
            onChange={(event) => actions.setFilter('maxPrice', event.target.value)}
          />
        </label>
        <button type="button" onClick={actions.clearFilters}>
          Reset filters
        </button>
      </div>

      <p className="state-banner">Showing {products.length} products from a 700-item simulated catalog.</p>

      <ProductList items={products} onAdd={actions.addToCart} />
    </section>
  )
}

export default HomePage
