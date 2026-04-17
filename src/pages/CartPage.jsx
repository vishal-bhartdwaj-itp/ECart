import { useStore } from '../context/useStore'

function CartPage() {
  const { state, cartTotals, actions } = useStore()

  return (
    <section>
      <h2>Cart</h2>
      {!state.cart.lines.length ? (
        <p className="state-banner">Your cart is empty.</p>
      ) : (
        <>
          <div className="list-stack">
            {state.cart.lines.map((line) => (
              <article key={line.id} className="cart-line">
                {line.image ? (
                  <img src={line.image} alt={line.title} className="cart-image" loading="lazy" />
                ) : (
                  <div className="cart-image cart-image-placeholder" aria-hidden="true" />
                )}
                <div>
                  <strong>{line.title}</strong>
                  <p className="muted">Snapshot price: ${line.snapshotPrice.toFixed(2)}</p>
                </div>
                <input
                  type="number"
                  min="0"
                  value={line.quantity}
                  onChange={(event) => actions.updateQty(line.id, Number(event.target.value))}
                />
              </article>
            ))}
          </div>
          <p className="state-banner">
            Total: {cartTotals.totalItems} items | ${cartTotals.totalAmount.toFixed(2)}
          </p>
          <button type="button" onClick={actions.submitOrder} disabled={state.checkoutLocked || !state.cart.lines.length}>
            {state.checkoutLocked ? 'Submitting...' : 'Place Order'}
          </button>
        </>
      )}
    </section>
  )
}

export default CartPage
