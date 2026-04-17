import OrderTimeline from '../components/OrderTimeline'
import { ORDER_STATES } from '../constants/orderStates'
import { useStore } from '../context/useStore'

function LifecyclePage() {
  const { state, actions } = useStore()
  const activeOrder = state.orders.find((order) => order.id === state.activeOrderId) || null

  return (
    <section>
      <h2>Order Lifecycle</h2>
      <OrderTimeline order={activeOrder} />

      {activeOrder && (
        <>
          <div className="panel-grid">
            <button type="button" onClick={() => actions.transitionActiveOrder(ORDER_STATES.ORDER_SUBMITTED, 'Manual retry')}>
              Retry Submission
            </button>
            <button type="button" onClick={() => actions.transitionActiveOrder(ORDER_STATES.ROLLED_BACK, 'User rollback')}>
              Rollback
            </button>
            <button type="button" onClick={() => actions.transitionActiveOrder(ORDER_STATES.CART_READY, 'Reset after rollback')}>
              Reset to Cart Ready
            </button>
          </div>

          <div className="list-stack">
            {activeOrder.history.map((entry, index) => (
              <article key={`${entry.state}-${index}`} className="history-row">
                <strong>{entry.state}</strong>
                <p className="muted">{new Date(entry.at).toLocaleString()}</p>
                <p>{entry.reason}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default LifecyclePage
