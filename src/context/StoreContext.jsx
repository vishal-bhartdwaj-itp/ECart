import { useEffect, useMemo, useReducer } from 'react'
import { ALLOWED_TRANSITIONS, ORDER_STATES } from '../constants/orderStates'
import { buildScaledProducts, hashCart, randomDelay, totalsFromCart } from '../utils/cart'
import { loadState, saveState, storageKeys } from '../utils/storage'
import { StoreContext } from './storeContextObject'

const NOTIFICATION_DEDUP_MS = 3000

const initialState = {
  products: [],
  categories: [],
  filters: {
    query: '',
    category: 'all',
    minPrice: '',
    maxPrice: '',
    sortBy: 'name-asc',
  },
  cart: {
    lines: [],
    version: 1,
    tokenVersion: 1,
    tokenConsumed: false,
  },
  orders: [],
  activeOrderId: null,
  checkoutLocked: false,
  notificationCenterOpen: false,
  notifications: {
    queue: [],
    history: [],
    dedupMap: {},
  },
}

function initializeState() {
  const stored = loadState()
  if (!stored) return initialState

  return {
    ...initialState,
    ...stored,
    products: [],
    categories: [],
  }
}

function transitionState(order, nextState, reason = '') {
  const allowed = ALLOWED_TRANSITIONS[order.state] || []
  if (!allowed.includes(nextState)) {
    return {
      ok: false,
      reason: `Invalid transition ${order.state} -> ${nextState}`,
      order,
    }
  }

  const updated = {
    ...order,
    state: nextState,
    updatedAt: Date.now(),
    history: [...order.history, { at: Date.now(), state: nextState, reason }],
  }

  return { ok: true, order: updated }
}

function enqueueNotification(state, payload) {
  const now = Date.now()
  const key = payload.dedupKey || `${payload.type}:${payload.message}`
  const last = state.notifications.dedupMap[key]

  if (last && now - last < NOTIFICATION_DEDUP_MS) {
    return state
  }

  const entry = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    timeoutMs: payload.timeoutMs ?? 4000,
    ...payload,
    dedupKey: key,
  }

  return {
    ...state,
    notifications: {
      queue: [...state.notifications.queue, entry],
      history: [entry, ...state.notifications.history].slice(0, 100),
      dedupMap: {
        ...state.notifications.dedupMap,
        [key]: now,
      },
    },
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_PRODUCTS':
      return {
        ...state,
        products: action.products,
        categories: action.categories,
      }
    case 'SET_FILTER':
      return {
        ...state,
        filters: {
          ...state.filters,
          [action.key]: action.value,
        },
      }
    case 'CLEAR_FILTERS':
      return {
        ...state,
        filters: initialState.filters,
      }
    case 'ADD_TO_CART': {
      const existing = state.cart.lines.find((line) => line.id === action.product.id)
      const lines = existing
        ? state.cart.lines.map((line) =>
            line.id === action.product.id ? { ...line, quantity: line.quantity + 1 } : line,
          )
        : [
            ...state.cart.lines,
            {
              id: action.product.id,
              title: action.product.title,
              image: action.product.image,
              category: action.product.category,
              snapshotPrice: action.product.price,
              quantity: 1,
            },
          ]

      const next = {
        ...state,
        cart: {
          ...state.cart,
          lines,
          version: state.cart.version + 1,
          tokenVersion: state.cart.tokenVersion + 1,
          tokenConsumed: false,
        },
      }

      return enqueueNotification(next, {
        type: 'success',
        message: `Cart updated: ${action.product.title}`,
        dedupKey: `added:${action.product.id}`,
      })
    }
    case 'UPDATE_QTY': {
      const lines = state.cart.lines
        .map((line) =>
          line.id === action.id ? { ...line, quantity: Math.max(0, action.quantity) } : line,
        )
        .filter((line) => line.quantity > 0)

      const next = {
        ...state,
        cart: {
          ...state.cart,
          lines,
          version: state.cart.version + 1,
          tokenVersion: state.cart.tokenVersion + 1,
          tokenConsumed: false,
        },
      }

      return enqueueNotification(next, {
        type: 'info',
        message: 'Cart updated successfully',
        dedupKey: `qty:${action.id}`,
      })
    }
    case 'EMPTY_CART':
      return {
        ...state,
        cart: {
          ...state.cart,
          lines: [],
          version: state.cart.version + 1,
          tokenVersion: state.cart.tokenVersion + 1,
          tokenConsumed: false,
        },
      }
    case 'DISMISS_NOTIFICATION':
      return {
        ...state,
        notifications: {
          ...state.notifications,
          queue: state.notifications.queue.filter((item) => item.id !== action.id),
        },
      }
    case 'NOTIFY':
      return enqueueNotification(state, action.payload)
    case 'TOGGLE_NOTIFICATION_CENTER':
      return {
        ...state,
        notificationCenterOpen: !state.notificationCenterOpen,
      }
    case 'SET_LOCK':
      return {
        ...state,
        checkoutLocked: action.value,
      }
    case 'SET_ACTIVE_ORDER':
      return {
        ...state,
        activeOrderId: action.id,
      }
    case 'NEW_ORDER':
      return {
        ...state,
        orders: [action.order, ...state.orders],
        activeOrderId: action.order.id,
      }
    case 'UPDATE_ORDER':
      return {
        ...state,
        orders: state.orders.map((order) => (order.id === action.order.id ? action.order : order)),
      }
    case 'CONSUME_TOKEN':
      return {
        ...state,
        cart: {
          ...state.cart,
          tokenConsumed: true,
        },
      }
    case 'HYDRATE_STATE':
      return {
        ...state,
        ...action.payload,
        products: state.products,
        categories: state.categories,
      }
    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, initializeState)

  useEffect(() => {
    saveState({
      filters: state.filters,
      cart: state.cart,
      orders: state.orders,
      activeOrderId: state.activeOrderId,
      notificationCenterOpen: state.notificationCenterOpen,
      notifications: state.notifications,
    })

    localStorage.setItem(storageKeys.CART_VERSION, String(state.cart.version))
    localStorage.setItem(storageKeys.CART_CHECKSUM, hashCart(state.cart.lines))
  }, [state])

  useEffect(() => {
    function onStorage(event) {
      if (event.key === storageKeys.CART_VERSION && event.newValue !== String(state.cart.version)) {
        dispatch({
          type: 'NOTIFY',
          payload: {
            type: 'warning',
            message: 'Cart conflict detected in another tab',
            dedupKey: 'storage-conflict',
          },
        })
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [state.cart.version])

  useEffect(() => {
    if (state.products.length > 0) return

    async function loadProducts() {
      try {
        const response = await fetch('https://fakestoreapi.com/products')
        const raw = await response.json()
        const scaled = buildScaledProducts(raw, 700)
        const categories = ['all', ...new Set(scaled.map((item) => item.category))]
        dispatch({ type: 'SET_PRODUCTS', products: scaled, categories })
      } catch {
        dispatch({
          type: 'NOTIFY',
          payload: { type: 'error', message: 'Failed to load products', dedupKey: 'product-load' },
        })
      }
    }

    loadProducts()
  }, [state.products.length])

  const cartTotals = useMemo(() => totalsFromCart(state.cart.lines), [state.cart.lines])

  async function submitOrder() {
    if (state.checkoutLocked) {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'warning',
          message: 'Retry blocked by idempotency lock',
          dedupKey: 'lock-block',
        },
      })
      return
    }

    if (state.cart.tokenConsumed) {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'warning',
          message: 'Checkout token reuse blocked',
          dedupKey: 'token-reuse',
        },
      })
      return
    }

    const cartChecksum = hashCart(state.cart.lines)
    const externalChecksum = localStorage.getItem(storageKeys.CART_CHECKSUM)
    if (externalChecksum && externalChecksum !== cartChecksum) {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'error',
          message: 'Cart tampering detected / cart conflict detected',
          dedupKey: 'tamper-checksum',
        },
      })
      return
    }

    const catalogMap = new Map(state.products.map((item) => [item.id, item.price]))
    const staleLine = state.cart.lines.find((line) => catalogMap.get(line.id) !== line.snapshotPrice)
    if (staleLine) {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'error',
          message: `Checkout validation failed: stale price for ${staleLine.title}`,
          dedupKey: `stale-${staleLine.id}`,
        },
      })
      return
    }

    dispatch({
      type: 'NOTIFY',
      payload: { type: 'success', message: 'Checkout validation passed', dedupKey: 'validation-ok' },
    })

    dispatch({ type: 'SET_LOCK', value: true })

    const idempotencyKey = `${cartChecksum}:${state.cart.tokenVersion}`
    if (localStorage.getItem(storageKeys.IDEMPOTENCY) === idempotencyKey) {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'warning',
          message: 'Retry blocked by idempotency',
          dedupKey: 'idempotency-block',
        },
      })
      dispatch({ type: 'SET_LOCK', value: false })
      return
    }

    const order = {
      id: `ord-${Date.now()}`,
      idempotencyKey,
      createdAt: Date.now(),
      state: ORDER_STATES.CART_READY,
      lines: state.cart.lines,
      totals: cartTotals,
      history: [{ at: Date.now(), state: ORDER_STATES.CART_READY, reason: 'Cart captured' }],
      diagnostics: [],
    }

    dispatch({ type: 'NEW_ORDER', order })

    const validated = transitionState(order, ORDER_STATES.CHECKOUT_VALIDATED, 'Validation passed')
    if (!validated.ok) {
      dispatch({
        type: 'NOTIFY',
        payload: { type: 'error', message: validated.reason, dedupKey: 'transition-validation' },
      })
      dispatch({ type: 'SET_LOCK', value: false })
      return
    }

    dispatch({ type: 'UPDATE_ORDER', order: validated.order })

    const submitted = transitionState(validated.order, ORDER_STATES.ORDER_SUBMITTED, 'Submission started')
    dispatch({ type: 'UPDATE_ORDER', order: submitted.order })
    dispatch({
      type: 'NOTIFY',
      payload: { type: 'info', message: 'Order submitted', dedupKey: 'order-submitted' },
    })

    localStorage.setItem(storageKeys.IDEMPOTENCY, idempotencyKey)

    try {
      await randomDelay(900, 2000)
      const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({
          lines: state.cart.lines.map((line) => ({ id: line.id, quantity: line.quantity })),
          checksum: cartChecksum,
        }),
      })

      const data = await response.json()

      const nextState =
        !response.ok || !data.id
          ? ORDER_STATES.ORDER_INCONSISTENT
          : Math.random() < 0.2
            ? ORDER_STATES.ORDER_FAILED
            : ORDER_STATES.ORDER_SUCCESS

      const done = transitionState(submitted.order, nextState, 'API response analyzed')
      if (!done.ok) {
        dispatch({ type: 'NOTIFY', payload: { type: 'error', message: done.reason, dedupKey: 'transition-end' } })
      } else {
        dispatch({ type: 'UPDATE_ORDER', order: done.order })
        dispatch({
          type: 'NOTIFY',
          payload: {
            type: nextState === ORDER_STATES.ORDER_SUCCESS ? 'success' : 'error',
            message:
              nextState === ORDER_STATES.ORDER_SUCCESS ? 'Order succeeded' : 'Order failed / inconsistent',
            dedupKey: `order-${nextState}`,
          },
        })
        if (nextState === ORDER_STATES.ORDER_SUCCESS) {
          dispatch({ type: 'EMPTY_CART' })
          dispatch({ type: 'CONSUME_TOKEN' })
        }
      }
    } catch {
      dispatch({
        type: 'NOTIFY',
        payload: {
          type: 'error',
          message: 'Order failed due to timeout/network issue',
          dedupKey: 'order-timeout',
        },
      })
    } finally {
      dispatch({ type: 'SET_LOCK', value: false })
    }
  }

  function transitionActiveOrder(nextState, reason) {
    const active = state.orders.find((order) => order.id === state.activeOrderId)
    if (!active) return

    const result = transitionState(active, nextState, reason)
    if (!result.ok) {
      dispatch({
        type: 'NOTIFY',
        payload: { type: 'warning', message: result.reason, dedupKey: `invalid-${nextState}` },
      })
      return
    }

    dispatch({ type: 'UPDATE_ORDER', order: result.order })
    dispatch({
      type: 'NOTIFY',
      payload: {
        type: 'info',
        message: `Order moved to ${nextState}`,
        dedupKey: `state-${active.id}-${nextState}`,
      },
    })
  }

  const value = {
    state,
    cartTotals,
    actions: {
      setFilter: (key, value) => dispatch({ type: 'SET_FILTER', key, value }),
      clearFilters: () => dispatch({ type: 'CLEAR_FILTERS' }),
      addToCart: (product) => dispatch({ type: 'ADD_TO_CART', product }),
      updateQty: (id, quantity) => dispatch({ type: 'UPDATE_QTY', id, quantity }),
      dismissNotification: (id) => dispatch({ type: 'DISMISS_NOTIFICATION', id }),
      toggleNotificationCenter: () => dispatch({ type: 'TOGGLE_NOTIFICATION_CENTER' }),
      submitOrder,
      setActiveOrder: (id) => dispatch({ type: 'SET_ACTIVE_ORDER', id }),
      transitionActiveOrder,
      notify: (payload) => dispatch({ type: 'NOTIFY', payload }),
    },
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
