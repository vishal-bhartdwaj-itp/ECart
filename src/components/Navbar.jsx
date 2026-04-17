import { NavLink } from 'react-router-dom'
import { useStore } from '../context/useStore'

function Navbar() {
  const { state, cartTotals, actions } = useStore()

  return (
    <header className="navbar">
      <div className="brand-group">
        <h1 className="brand">AppMod Store</h1>
        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/cart">Cart ({cartTotals.totalItems})</NavLink>
          <NavLink to="/orders">Orders</NavLink>
          <NavLink to="/order-lifecycle">Order Lifecycle</NavLink>
        </nav>
      </div>

      <div className="filter-toolbar">
        <input
          value={state.filters.query}
          onChange={(event) => actions.setFilter('query', event.target.value)}
          placeholder="Search products"
          aria-label="Search products"
        />

        <select
          value={state.filters.category}
          onChange={(event) => actions.setFilter('category', event.target.value)}
          aria-label="Filter by category"
        >
          {state.categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={state.filters.sortBy}
          onChange={(event) => actions.setFilter('sortBy', event.target.value)}
          aria-label="Sort products"
        >
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="price-asc">Price Low-High</option>
          <option value="price-desc">Price High-Low</option>
        </select>

        <button type="button" onClick={actions.toggleNotificationCenter}>
          Notifications ({state.notifications.queue.length})
        </button>
      </div>
    </header>
  )
}

export default Navbar
