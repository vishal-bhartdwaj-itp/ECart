import { ORDER_STATES } from '../constants/orderStates'

const orderedStates = [
  ORDER_STATES.CART_READY,
  ORDER_STATES.CHECKOUT_VALIDATED,
  ORDER_STATES.ORDER_SUBMITTED,
  ORDER_STATES.ORDER_SUCCESS,
  ORDER_STATES.ORDER_FAILED,
  ORDER_STATES.ORDER_INCONSISTENT,
  ORDER_STATES.ROLLED_BACK,
]

function OrderTimeline({ order }) {
  if (!order) return <p className="state-banner">Pick an order to inspect lifecycle</p>

  return (
    <section className="timeline" aria-label="Order timeline">
      {orderedStates.map((state) => {
        const inHistory = order.history.some((entry) => entry.state === state)
        const isCurrent = order.state === state
        return (
          <article key={state} className={`timeline-item ${inHistory ? 'active' : ''} ${isCurrent ? 'current' : ''}`}>
            <h4>{state}</h4>
            <p>{inHistory ? 'Reached' : 'Pending'}</p>
          </article>
        )
      })}
    </section>
  )
}

export default OrderTimeline
