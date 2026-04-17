import { useStore } from '../context/useStore'

function OrdersPage() {
  const { state, actions } = useStore()

  return (
    <section>
      <h2>Orders</h2>
      {!state.orders.length && <p className="state-banner">No orders yet.</p>}
      <div className="list-stack">
        {state.orders.map((order) => (
          <button
            type="button"
            key={order.id}
            className="order-card"
            onClick={() => actions.setActiveOrder(order.id)}
          >
            <div>
              <strong>{order.id}</strong>
              <p className="muted">State: {order.state}</p>
            </div>
            <span>${order.totals.totalAmount.toFixed(2)}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default OrdersPage
