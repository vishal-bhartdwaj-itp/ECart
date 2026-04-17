import { useEffect } from 'react'
import { useStore } from '../context/useStore'

function NotificationToaster() {
  const { state, actions } = useStore()
  const dismissNotification = actions.dismissNotification

  useEffect(() => {
    const timers = state.notifications.queue.map((toast) =>
      setTimeout(() => {
        dismissNotification(toast.id)
      }, toast.timeoutMs),
    )

    return () => {
      timers.forEach((timer) => clearTimeout(timer))
    }
  }, [state.notifications.queue, dismissNotification])

  return (
    <section className="toaster" aria-live="polite" aria-atomic="false">
      {state.notifications.queue.map((toast) => (
        <article key={toast.id} className={`toast toast-${toast.type}`} role="status">
          <p>{toast.message}</p>
          <button type="button" onClick={() => dismissNotification(toast.id)}>
            Dismiss
          </button>
        </article>
      ))}
    </section>
  )
}

export default NotificationToaster
