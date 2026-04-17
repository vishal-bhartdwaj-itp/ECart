import { useMemo, useState } from 'react'
import { useStore } from '../context/useStore'

function NotificationCenter() {
  const { state } = useStore()
  const [typeFilter, setTypeFilter] = useState('all')

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return state.notifications.history
    return state.notifications.history.filter((item) => item.type === typeFilter)
  }, [state.notifications.history, typeFilter])

  if (!state.notificationCenterOpen) return null

  return (
    <aside className="notification-center" aria-label="Notification center">
      <div className="row-between">
        <strong>Notification History</strong>
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
          <option value="all">All</option>
          <option value="success">Success</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
        </select>
      </div>
      <ul>
        {filtered.slice(0, 20).map((item) => (
          <li key={item.id}>
            <span className={`tag tag-${item.type}`}>{item.type}</span>
            <span>{item.message}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export default NotificationCenter
