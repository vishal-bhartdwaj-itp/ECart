# Frontend Assessment Submission - Secure High-Performance Checkout

This repository contains a **frontend-only commerce checkout simulation** built with **React 19 + Vite**.
It is designed to satisfy the intern assessment requirements for performance, checkout validation/tampering detection, order lifecycle state modeling, in-app notifications, and mobile-first responsiveness.

## 1) Objective Coverage

This app implements all core objective areas from the assessment:

- High-volume cart/product experience (700-item simulated catalog)
- Frontend-only checkout validation and tampering/conflict detection
- Explicit order lifecycle state machine with transition blocking
- In-app non-blocking notification system with queue + dedup + ARIA
- Mobile-first responsive UI across primary breakpoints
- Frontend persistence + refresh recovery for lifecycle and cart state

## 2) Tech Stack

- React 19
- Vite
- React Router DOM
- CSS (mobile-first)
- Browser storage (`localStorage`) for persistence, recovery, and simulated integrity checks

## 3) Public APIs Used

Only approved APIs are used:

- Product source: [Fake Store API](https://fakestoreapi.com/)
- Simulated order submission: [JSONPlaceholder](https://jsonplaceholder.typicode.com/)

No backend, no payment gateway, and no private API are introduced.

## 4) Architecture Write-Up (Data Flow + State Machine)

### 4.1 High-Level Data Flow

- App initializes in `StoreProvider`
- Provider attempts hydrate from persisted browser state
- Products are fetched from Fake Store API and expanded to 700 entries
- UI pages consume global state through `useStore`
- Cart and lifecycle changes are dispatched via reducer actions
- Checkout pipeline runs in provider action `submitOrder`
- Notifications are queued and displayed via toaster + history center
- Persisted store is updated after every state change for refresh recovery

### 4.2 State Ownership

Global state includes:

- Product catalog + categories
- Filters (query/category/price/sort)
- Cart lines + cart version + token/idempotency metadata
- Orders history + active order pointer
- Checkout lock state
- Notification queue/history/dedup metadata

### 4.3 Order State Machine (Explicit Transitions)

Mandatory states implemented:

- `CART_READY`
- `CHECKOUT_VALIDATED`
- `ORDER_SUBMITTED`
- `ORDER_SUCCESS`
- `ORDER_FAILED`
- `ORDER_INCONSISTENT`
- `ROLLED_BACK`

Transition rules are explicit and centralized via allowed transition map.
Invalid transitions are blocked and surfaced with reason.

Allowed transition set:

- `CART_READY -> CHECKOUT_VALIDATED`
- `CHECKOUT_VALIDATED -> ORDER_SUBMITTED`
- `ORDER_SUBMITTED -> ORDER_SUCCESS | ORDER_FAILED | ORDER_INCONSISTENT`
- `ORDER_FAILED -> ORDER_SUBMITTED | ROLLED_BACK`
- `ORDER_INCONSISTENT -> ORDER_SUBMITTED | ROLLED_BACK`
- `ROLLED_BACK -> CART_READY`
- `ORDER_SUCCESS -> (terminal)`

### 4.4 Refresh Recovery

On refresh, persisted state is loaded from `localStorage`:

- cart lines and versioning metadata
- order list + active order
- lifecycle history
- notification history/queue metadata

This ensures the app resumes previously reached order states safely.

## 5) Functional Features Implemented

### 5.1 Pages (as requested)

- Home
- Cart
- Orders
- Order Lifecycle

Each page is route-based and lazy-loaded.

### 5.2 Navbar + Controls

Left:

- Application name
- Home / Cart / Orders / Order Lifecycle links

Right:

- Search
- Category filter
- Sort by name and price
- Notification center toggle

Additional useful filters included:

- Min price
- Max price

### 5.3 Product Images

Product images are shown in:

- Product list cards
- Cart line items

Image data is sourced from Fake Store API product `image` field.

### 5.4 Mobile-First UX

- Base layout optimized for small screens first
- Sticky top navbar
- Touch-friendly controls
- Timeline adjusts to larger screens with expanded multi-column layout
- No horizontal scrolling in intended flow

## 6) Notification Design & Rules

### 6.1 Types (required)

- success (green)
- warning (amber)
- error (red)
- info (blue)

### 6.2 Trigger Coverage (required)

Implemented notifications include:

- Cart updated successfully
- Cart conflict/tampering detected
- Checkout validation passed/failed
- Order submitted / succeeded / failed/inconsistent
- Retry blocked by lock/idempotency/token reuse

### 6.3 Hard Requirements

- **Queued:** notifications append to queue, never overwrite current one
- **Deduped:** repeated event keys are suppressed for short window (3s)
- **Auto-dismiss:** each toast closes after timeout
- **Manual dismiss:** each toast has explicit dismiss button
- **Accessible announcement:** toaster uses ARIA live region (`aria-live="polite"`)

### 6.4 Bonus Implemented

- Notification center panel with history
- History filtering by type (all/success/info/warning/error)

## 7) Checkout Validation & Tampering Strategy (Frontend-Only)

The app combines multiple required frontend mechanisms:

- Cart versioning persisted in storage
- Cross-tab cart conflict detection through `storage` event
- Cart checksum/hash integrity check (`id:qty:snapshotPrice`)
- Baseline snapshot price validation against latest catalog state
- Idempotency key per checkout attempt (persisted)
- Submission lock to prevent double-click duplicate place order
- Checkout token-consumption simulation (reuse blocked)
- Non-sensitive audit trail through order history + notifications

### 7.1 Validation Sequence Before Submission

1. Block if lock already active
2. Block if checkout token already consumed
3. Compare current checksum vs persisted checksum (tampering/conflict detection)
4. Validate each line’s snapshot price against latest product snapshot
5. Emit checkout validation pass/fail notification
6. Build idempotency key and block duplicate key reuse
7. Continue to submission

## 8) Performance Techniques + Evidence Plan

At least two required techniques are implemented (more included):

- Virtualization/windowing on product list (render visible rows + overscan)
- `React.memo` for product row rendering
- Debounced search input (reduces rapid recomputes)
- `useMemo` derived filtering/sorting of product set
- Route-level code splitting with `lazy` + `Suspense`

### 8.1 How to capture evidence for submission

Run and record:

- DevTools performance profile during fast scroll in Home list
- Screenshot showing large catalog count (`700`)
- Screenshots of lazy route chunk loading from network/devtools
- Optional FPS/paint timing notes while interacting with list + filters

## 9) Mandatory Edge-Case Matrix (Implemented/Test Plan)

- **Refresh during checkout:** persisted state restores lifecycle and active order context
- **Double-click Place Order:** logical lock blocks duplicate submit window
- **Two tabs cart change:** storage version mismatch emits conflict warning
- **API delay/timeout simulation:** randomized delay and error path drive failed/inconsistent outcomes
- **Partial/invalid response simulation:** response validity check can move state to `ORDER_INCONSISTENT`
- **State mismatch (submitted vs persistence fail):** mapped to `ORDER_INCONSISTENT`
- **Retry vs rollback decision:** lifecycle page provides manual retry/rollback transitions

## 10) Console Debugging, Breakpoint Debugging, Transmission Observability, Structured Logging & Metrics

### 10.1 Console Debugging

Recommended dev diagnostics:

- Observe order transitions and notification emissions in browser console
- Inspect storage keys for checksum/version/idempotency:
  - `intern-assessment:cart-version`
  - `intern-assessment:cart-checksum`
  - `intern-assessment:last-idempotency`

### 10.2 Breakpoint Debugging

Suggested breakpoint locations:

- `submitOrder()` validation gate checks
- transition function where invalid transitions are blocked
- reducer cases: `ADD_TO_CART`, `UPDATE_QTY`, `NEW_ORDER`, `UPDATE_ORDER`

### 10.3 Data Transmission Observability

- Inspect network `POST` to JSONPlaceholder
- Confirm idempotency header: `x-idempotency-key`
- Validate payload contains line ids/qty and checksum

### 10.4 Structured Logging & Metrics (Frontend)

Current structured traces already exist in state history and notifications.
For demo, capture metrics manually from UI session:

- Number of checkout attempts
- Number of blocked retries/idempotency events
- Number of validation failures
- Number of successful completions

## 11) PWA Status

PWA was optional in this phase and is not fully implemented yet.
Core offline/service-worker behavior can be added as next enhancement without changing feature architecture.

## 12) Run Instructions

```bash
npm install
npm run dev
```

Build check:

```bash
npm run lint
npm run build
```

## 13) Feature Walkthrough Checklist (for screen recording)

Use this exact flow for your final video:

- Open Home and show large catalog count
- Demonstrate search/filter/sort and product images
- Add item to cart and show in-app toast
- Quickly re-add same item and show dedup behavior
- Open Cart, edit quantity, then place order
- Show checkout validation notification
- Show order submission and terminal outcome notification
- Open Orders page and select an order
- Open Order Lifecycle page and show state timeline/history
- Demonstrate invalid transition attempt (blocked with reason notification)
- Demonstrate retry and rollback path
- Open second tab and mutate cart to show cross-tab conflict detection

## 14) Originality Declaration

I declare that this implementation is original work created for the assessment, using only the allowed public APIs and standard open-source tooling. No backend service, private API, or copied proprietary project code is used.

## 15) Repository Structure

- `src/context/StoreContext.jsx`: central reducer, checkout orchestration, lifecycle transitions
- `src/components/`: navbar, virtual product list, notification toaster/history, timeline
- `src/pages/`: Home, Cart, Orders, Order Lifecycle
- `src/constants/orderStates.js`: explicit state machine vocabulary + transitions
- `src/utils/cart.js`: scaling, checksum, totals, delay simulation
- `src/utils/storage.js`: persisted key management

## 16) Known Limitations and Next Enhancements

- Product virtualization uses a fixed row height; dynamic measurement can be added later
- Notification center currently filters by type only; search/export can be added
- PWA offline manifest/service worker not yet integrated
- Add dedicated metrics dashboard page if required by reviewer

