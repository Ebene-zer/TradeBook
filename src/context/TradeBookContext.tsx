import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import { ApiError, api, getToken, newId, setToken } from '@/lib/api'
import { flushOutbox, outbox, type OutboxOp } from '@/lib/outbox'
import {
  displayPhone,
  mapActivity,
  mapCustomer,
  mapProduct,
  mapSuggestion,
  type ServerActivity,
  type ServerBusiness,
  type ServerCustomer,
  type ServerProduct,
  type ServerSuggestion,
  type ServerUser,
} from '@/lib/mappers'

// ───────────────────────── Types used by the pages ─────────────────────────

export type ProductCategory = 'Grains & Oil' | 'Beverages' | 'Pantry' | 'Other'

export interface ShopProfile {
  shopName: string
  ownerName: string
  marketTown: string
  phone: string
  /** Never stored; kept for form compatibility. */
  pin: string
}

export interface Product {
  id: string
  name: string
  price: number
  qty: number
  minQty: number
  category: ProductCategory
  unitLabel: string
}

export interface RestockSuggestion {
  id: string
  productId: string
  productName: string
  stockInfo: string
  suggestedQty: number
  unit: string
  reason: string
  status: 'pending' | 'accepted' | 'dismissed'
}

export interface CreditCustomer {
  id: string
  name: string
  phone: string
  note: string
  balance: number
  smsSent: boolean
}

export type TransactionKind = 'credit' | 'paid' | 'partial' | 'repayment'

export interface SaleTransaction {
  id: string
  customerName: string
  summary: string
  /** Sale total, or repayment amount. */
  amount: number
  /** Cash received (sales: amount paid now; repayments: the amount). */
  paid: number
  /** Amount added to credit (sales only). */
  credit: number
  isPositiveInflow?: boolean
  kind: TransactionKind
  /** ISO timestamp. */
  date: string
  time: string
  synced: boolean
  period: 'today' | 'week' | 'month'
}

export type DateRange = 'Today' | 'This Week' | 'This Month'

export interface PeriodStats {
  salesCount: number
  cashReceived: number
  creditGiven: number
  totalSales: number
  sales: SaleTransaction[]
}

export interface CartItemInput {
  productId: string
  qty: number
}

export interface CompleteSaleInput {
  items: CartItemInput[]
  paymentMode: 'cash' | 'partial' | 'credit'
  customerId?: string
  paidNow: number
}

interface CachedState {
  businessId: string | null
  profile: ShopProfile
  products: Product[]
  customers: CreditCustomer[]
  transactions: SaleTransaction[]
  suggestions: RestockSuggestion[]
  /** Suggestions the trader dismissed, by product id → day (YYYY-MM-DD). */
  dismissed: Record<string, string>
  lastSyncedAt: string | null
}

const CACHE_KEY = 'sikabook_cache_v2'

const EMPTY_STATE: CachedState = {
  businessId: null,
  profile: { shopName: '', ownerName: '', marketTown: '', phone: '', pin: '' },
  products: [],
  customers: [],
  transactions: [],
  suggestions: [],
  dismissed: {},
  lastSyncedAt: null,
}

function loadCache(): CachedState {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? { ...EMPTY_STATE, ...(JSON.parse(raw) as CachedState) } : EMPTY_STATE
  } catch {
    return EMPTY_STATE
  }
}

// ───────────────────────── Helpers ─────────────────────────

export function formatCedis(value: number, decimals = 2): string {
  return `GH₵ ${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
}

function startOf(range: DateRange, now = new Date()): Date {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  if (range === 'This Week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7)) // Monday
  if (range === 'This Month') d.setDate(1)
  return d
}

function periodOf(iso: string): SaleTransaction['period'] {
  const t = new Date(iso).getTime()
  if (t >= startOf('Today').getTime()) return 'today'
  if (t >= startOf('This Week').getTime()) return 'week'
  return 'month'
}

const round2 = (n: number) => Math.round(n * 100) / 100

const todayKey = () => new Date().toISOString().slice(0, 10)

// ───────────────────────── Context ─────────────────────────

interface TradeBookContextValue {
  // auth
  isAuthenticated: boolean
  register: (input: {
    phone: string
    pin: string
    shopName: string
    marketTown?: string
  }) => Promise<void>
  signIn: (phone: string, pin: string) => Promise<void>
  signOut: () => void

  // data
  profile: ShopProfile
  products: Product[]
  customers: CreditCustomer[]
  transactions: SaleTransaction[]
  suggestions: RestockSuggestion[]
  pendingCount: number
  failedCount: number
  isSyncing: boolean
  lastSyncedAt: string | null

  // derived
  totalProductCount: number
  lowStockProducts: Product[]
  activeSuggestions: RestockSuggestion[]
  totalCreditOwed: number
  owingCustomersCount: number
  highestBalanceCustomer: CreditCustomer | undefined
  todaySalesCount: number
  todayCashReceived: number
  todayCreditGiven: number
  todayTotalSales: number
  periodStats: (range: DateRange) => PeriodStats

  // actions: all work offline; changes sync when online
  updateShopProfile: (next: ShopProfile) => void
  syncNow: () => Promise<void>
  adjustProductStock: (productId: string, delta: number) => void
  addProduct: (input: {
    name: string
    price: number
    qty: number
    minQty: number
    category: ProductCategory
  }) => void
  acceptRestockSuggestion: (suggestionId: string) => void
  editRestockSuggestionQty: (suggestionId: string, qty: number) => void
  dismissRestockSuggestion: (suggestionId: string) => void
  recordCustomerPayment: (customerId: string, amount: number) => void
  addCustomer: (input: { name: string; phone: string; balance: number }) => void
  sendSmsReminder: (customerId: string) => void
  remindAllCustomers: () => number
  completeSale: (input: CompleteSaleInput) => { total: number; creditAdded: number }
}

const TradeBookContext = createContext<TradeBookContextValue | null>(null)

export function TradeBookProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CachedState>(loadCache)
  const [token, setTokenState] = useState<string | null>(getToken)
  const [queue, setQueue] = useState<OutboxOp[]>(outbox.list)
  const [failedCount, setFailedCount] = useState(() => outbox.failed().length)
  const [isSyncing, setIsSyncing] = useState(false)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  /** Update state and the ref together so back-to-back actions see fresh data. */
  const update = useCallback((fn: (prev: CachedState) => CachedState) => {
    stateRef.current = fn(stateRef.current)
    setState(stateRef.current)
  }, [])

  const refreshQueue = useCallback(() => {
    setQueue(outbox.list())
    setFailedCount(outbox.failed().length)
  }, [])

  // Set once `sync` exists; lets enqueue trigger a sync without a dependency cycle.
  const syncSoonRef = useRef<() => void>(() => {})
  const syncTimer = useRef<number | undefined>(undefined)

  const enqueue = useCallback(
    (op: Omit<OutboxOp, 'createdAt' | 'attempts'>) => {
      outbox.add(op)
      refreshQueue()
      // Send shortly after the change (batched if several happen together).
      window.clearTimeout(syncTimer.current)
      syncTimer.current = window.setTimeout(() => syncSoonRef.current(), 300)
    },
    [refreshQueue],
  )

  const signOut = useCallback(() => {
    setToken(null)
    setTokenState(null)
  }, [])

  /** Replace local data with the server's copy (only when nothing is waiting to sync). */
  const pullFromServer = useCallback(async () => {
    const from = new Date(Math.min(startOf('This Month').getTime(), startOf('This Week').getTime()))
    const [me, business, products, customers, activity, suggestions] = await Promise.all([
      api<ServerUser>('/auth/me'),
      api<ServerBusiness>('/business'),
      api<ServerProduct[]>('/products'),
      api<ServerCustomer[]>('/customers'),
      api<ServerActivity>(`/reports/activity?from=${encodeURIComponent(from.toISOString())}`),
      api<ServerSuggestion[]>('/restock/suggestions'),
    ])
    if (outbox.list().length > 0) return // new local changes arrived meanwhile

    update((prev) => {
      const dismissed = Object.fromEntries(
        Object.entries(prev.dismissed).filter(([, day]) => day === todayKey()),
      )
      return {
        ...prev,
        businessId: business.id,
        profile: {
          shopName: business.name,
          ownerName: me.name ?? '',
          marketTown: business.location ?? '',
          phone: displayPhone(me.phone),
          pin: '',
        },
        products: products.map(mapProduct),
        customers: customers.map(mapCustomer),
        transactions: mapActivity(activity, formatTime, periodOf),
        suggestions: suggestions.map((s) =>
          mapSuggestion(s, dismissed[s.productId] ? 'dismissed' : 'pending'),
        ),
        dismissed,
        lastSyncedAt: new Date().toISOString(),
      }
    })
  }, [update])

  /** Send queued changes in order, then refresh from the server. */
  const sync = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!getToken()) return
      setIsSyncing(true)
      try {
        const result = await flushOutbox()
        refreshQueue()
        if (result.unauthorized) {
          toast.error('Your session has expired. Please sign in again.')
          signOut()
          return
        }
        for (const op of result.failed) {
          toast.error(`Could not sync ${op.label}`, { description: op.lastError })
        }
        if (result.offline) {
          if (!opts.silent) toast.info('You are offline. Changes are saved on this phone.')
          return
        }
        if (outbox.list().length === 0) await pullFromServer()
        if (!opts.silent) toast.success('All records synced')
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          signOut()
        } else if (!opts.silent) {
          toast.error('Sync failed. It will retry automatically.')
        }
      } finally {
        setIsSyncing(false)
      }
    },
    [pullFromServer, refreshQueue, signOut],
  )

  useEffect(() => {
    syncSoonRef.current = () => void sync({ silent: true })
  }, [sync])

  // Sync on start, when the connection returns, and every minute (FR-044).
  useEffect(() => {
    if (!token) return
    void sync({ silent: true })
    const onOnline = () => void sync({ silent: true })
    window.addEventListener('online', onOnline)
    const timer = window.setInterval(() => void sync({ silent: true }), 60_000)
    return () => {
      window.removeEventListener('online', onOnline)
      window.clearInterval(timer)
    }
  }, [token, sync])

  // ── auth ──

  const startSession = useCallback(
    (newToken: string, businessId: string | undefined) => {
      // Signing in to a different shop: drop the previous shop's cached data and queue.
      if (stateRef.current.businessId && stateRef.current.businessId !== businessId) {
        outbox.clear()
        refreshQueue()
        update(() => EMPTY_STATE)
      }
      update((prev) => ({ ...prev, businessId: businessId ?? null }))
      setToken(newToken)
      setTokenState(newToken)
    },
    [refreshQueue, update],
  )

  const register = useCallback<TradeBookContextValue['register']>(
    async (input) => {
      const res = await api<{ token: string; user: ServerUser }>('/auth/register', {
        method: 'POST',
        body: input,
        auth: false,
      })
      startSession(res.token, res.user.businesses?.[0]?.id)
    },
    [startSession],
  )

  const signIn = useCallback<TradeBookContextValue['signIn']>(
    async (phone, pin) => {
      const res = await api<{ token: string }>('/auth/login', {
        method: 'POST',
        body: { phone, pin },
        auth: false,
      })
      setToken(res.token)
      const me = await api<ServerUser>('/auth/me')
      startSession(res.token, me.businesses?.[0]?.id)
    },
    [startSession],
  )

  // ── actions: update local state immediately, queue the server call ──

  const updateShopProfile = useCallback(
    (next: ShopProfile) => {
      update((prev) => ({ ...prev, profile: { ...next, pin: '' } }))
      enqueue({
        id: newId(),
        method: 'PATCH',
        path: '/business',
        body: { name: next.shopName, location: next.marketTown },
        label: 'shop profile update',
      })
    },
    [enqueue, update],
  )

  const adjustProductStock = useCallback(
    (productId: string, delta: number) => {
      const product = stateRef.current.products.find((p) => p.id === productId)
      if (!product) return
      const applied = Math.max(delta, -product.qty) // never below zero (FR-011)
      if (applied === 0) return
      update((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, qty: p.qty + applied } : p,
        ),
      }))
      const id = newId()
      enqueue({
        id,
        method: 'POST',
        path: `/products/${productId}/stock`,
        body: {
          id,
          type: applied > 0 ? 'STOCK_IN' : 'STOCK_OUT',
          quantity: Math.abs(applied),
          movementDate: new Date().toISOString(),
        },
        label: `stock update for ${product.name}`,
      })
    },
    [enqueue, update],
  )

  const addProduct = useCallback<TradeBookContextValue['addProduct']>(
    (input) => {
      const id = newId()
      update((prev) => ({
        ...prev,
        products: [
          {
            id,
            name: input.name,
            price: input.price,
            qty: input.qty,
            minQty: input.minQty,
            category: input.category,
            unitLabel: 'units',
          },
          ...prev.products,
        ],
      }))
      enqueue({
        id,
        method: 'POST',
        path: '/products',
        body: {
          id,
          name: input.name,
          category: input.category,
          unit: 'units',
          sellingPrice: input.price,
          openingQuantity: input.qty,
          lowStockThreshold: input.minQty,
        },
        label: `new product ${input.name}`,
      })
    },
    [enqueue, update],
  )

  const acceptRestockSuggestion = useCallback(
    (suggestionId: string) => {
      const target = stateRef.current.suggestions.find((s) => s.id === suggestionId)
      if (!target || target.status !== 'pending') return
      update((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === suggestionId ? { ...s, status: 'accepted' } : s,
        ),
      }))
      // Accepting means the trader restocked: record it as stock-in.
      adjustProductStock(target.productId, target.suggestedQty)
    },
    [adjustProductStock, update],
  )

  const editRestockSuggestionQty = useCallback(
    (suggestionId: string, qty: number) => {
      update((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === suggestionId ? { ...s, suggestedQty: Math.max(1, qty) } : s,
        ),
      }))
    },
    [update],
  )

  const dismissRestockSuggestion = useCallback(
    (suggestionId: string) => {
      update((prev) => {
        const target = prev.suggestions.find((s) => s.id === suggestionId)
        return {
          ...prev,
          dismissed: target
            ? { ...prev.dismissed, [target.productId]: todayKey() }
            : prev.dismissed,
          suggestions: prev.suggestions.map((s) =>
            s.id === suggestionId ? { ...s, status: 'dismissed' } : s,
          ),
        }
      })
    },
    [update],
  )

  const recordCustomerPayment = useCallback(
    (customerId: string, amount: number) => {
      const customer = stateRef.current.customers.find((c) => c.id === customerId)
      if (!customer || amount <= 0) return
      const applied = round2(Math.min(customer.balance, amount)) // no overpayment (FR-031)
      if (applied <= 0) return
      const nextBalance = round2(customer.balance - applied)
      const id = newId()
      const now = new Date()
      update((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? {
                ...c,
                balance: nextBalance,
                note: nextBalance === 0 ? 'Cleared' : `Paid GH₵ ${applied.toFixed(0)}`,
              }
            : c,
        ),
        transactions: [
          {
            id,
            customerName: customer.name,
            summary: `Repayment · Bal GH₵ ${nextBalance.toFixed(0)}`,
            amount: applied,
            paid: applied,
            credit: 0,
            isPositiveInflow: true,
            kind: 'repayment',
            date: now.toISOString(),
            time: formatTime(now),
            synced: false,
            period: 'today',
          },
          ...prev.transactions,
        ],
      }))
      enqueue({
        id,
        method: 'POST',
        path: '/credit/repayments',
        body: { id, customerId, amount: applied, paymentDate: now.toISOString() },
        label: `payment of ${formatCedis(applied)} from ${customer.name}`,
      })
    },
    [enqueue, update],
  )

  const addCustomer = useCallback<TradeBookContextValue['addCustomer']>(
    (input) => {
      const id = newId()
      const balance = round2(Math.max(0, input.balance))
      update((prev) => ({
        ...prev,
        customers: [
          {
            id,
            name: input.name,
            phone: input.phone,
            note: balance > 0 ? 'New credit' : 'No balance',
            balance,
            smsSent: false,
          },
          ...prev.customers,
        ],
      }))
      enqueue({
        id,
        method: 'POST',
        path: '/customers',
        body: { id, name: input.name, phone: input.phone || undefined },
        label: `new customer ${input.name}`,
      })
      if (balance > 0) {
        const creditId = newId()
        enqueue({
          id: creditId,
          method: 'POST',
          path: '/credit',
          body: { id: creditId, customerId: id, amount: balance },
          label: `opening balance for ${input.name}`,
        })
      }
    },
    [enqueue, update],
  )

  const sendSmsReminder = useCallback(
    (customerId: string) => {
      const customer = stateRef.current.customers.find((c) => c.id === customerId)
      if (!customer) return
      update((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === customerId ? { ...c, smsSent: true } : c)),
      }))
      const key = newId()
      enqueue({
        id: key,
        method: 'POST',
        path: '/sms/reminders',
        body: { customerId, idempotencyKey: key },
        label: `SMS reminder to ${customer.name}`,
      })
    },
    [enqueue, update],
  )

  const remindAllCustomers = useCallback(() => {
    const targets = stateRef.current.customers.filter((c) => c.balance > 0 && !c.smsSent)
    targets.forEach((c) => sendSmsReminder(c.id))
    return targets.length
  }, [sendSmsReminder])

  const completeSale = useCallback(
    (input: CompleteSaleInput) => {
      const { products, customers } = stateRef.current
      const lines = input.items
        .filter((i) => i.qty > 0)
        .map((i) => ({ item: i, product: products.find((p) => p.id === i.productId) }))
        .filter((l): l is { item: CartItemInput; product: Product } => !!l.product)

      const total = round2(lines.reduce((s, l) => s + l.product.price * l.item.qty, 0))
      const paidNow =
        input.paymentMode === 'cash'
          ? total
          : input.paymentMode === 'credit'
            ? 0
            : round2(Math.min(total, Math.max(0, input.paidNow)))
      const creditAdded = round2(total - paidNow)
      const customer = input.customerId
        ? customers.find((c) => c.id === input.customerId)
        : undefined

      const id = newId()
      const now = new Date()
      const kind: TransactionKind =
        creditAdded === 0 ? 'paid' : paidNow === 0 ? 'credit' : 'partial'

      update((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const line = lines.find((l) => l.product.id === p.id)
          return line ? { ...p, qty: Math.max(0, p.qty - line.item.qty) } : p
        }),
        customers:
          creditAdded > 0 && customer
            ? prev.customers.map((c) =>
                c.id === customer.id
                  ? {
                      ...c,
                      balance: round2(c.balance + creditAdded),
                      note:
                        paidNow > 0 ? 'Partial paid' : `Credit +GH₵ ${creditAdded.toFixed(0)}`,
                    }
                  : c,
              )
            : prev.customers,
        transactions: [
          {
            id,
            customerName: kind === 'paid' || !customer ? 'Walk-in Sale' : customer.name,
            summary: `${lines
              .map((l) => `${l.item.qty}x ${l.product.name.split(' (')[0]}`)
              .join(', ')} · ${kind === 'paid' ? 'Cash' : kind === 'partial' ? 'Partial' : 'Credit'}`,
            amount: total,
            paid: paidNow,
            credit: creditAdded,
            kind,
            date: now.toISOString(),
            time: formatTime(now),
            synced: false,
            period: 'today',
          },
          ...prev.transactions,
        ],
      }))

      enqueue({
        id,
        method: 'POST',
        path: '/sales',
        body: {
          id,
          customerId: creditAdded > 0 ? customer?.id : undefined,
          items: lines.map((l) => ({ productId: l.product.id, quantity: l.item.qty })),
          amountPaid: paidNow,
          saleDate: now.toISOString(),
        },
        label: `sale of ${formatCedis(total)}`,
      })

      return { total, creditAdded }
    },
    [enqueue, update],
  )

  const value = useMemo<TradeBookContextValue>(() => {
    const pendingIds = new Set(queue.map((op) => op.id))
    const transactions = state.transactions.map((t) => ({
      ...t,
      synced: !pendingIds.has(t.id),
      period: periodOf(t.date),
    }))

    const periodStats = (range: DateRange): PeriodStats => {
      const since = startOf(range).getTime()
      const inRange = transactions.filter((t) => new Date(t.date).getTime() >= since)
      const sales = inRange.filter((t) => t.kind !== 'repayment')
      return {
        salesCount: sales.length,
        cashReceived: round2(inRange.reduce((s, t) => s + t.paid, 0)),
        creditGiven: round2(sales.reduce((s, t) => s + t.credit, 0)),
        totalSales: round2(sales.reduce((s, t) => s + t.amount, 0)),
        sales,
      }
    }
    const today = periodStats('Today')
    const owingCustomers = state.customers.filter((c) => c.balance > 0)

    return {
      isAuthenticated: !!token,
      register,
      signIn,
      signOut,
      profile: state.profile,
      products: state.products,
      customers: state.customers,
      transactions,
      suggestions: state.suggestions,
      pendingCount: queue.length,
      failedCount,
      isSyncing,
      lastSyncedAt: state.lastSyncedAt,
      totalProductCount: state.products.length,
      lowStockProducts: state.products.filter((p) => p.qty <= p.minQty),
      activeSuggestions: state.suggestions.filter((s) => s.status === 'pending'),
      totalCreditOwed: round2(owingCustomers.reduce((s, c) => s + c.balance, 0)),
      owingCustomersCount: owingCustomers.length,
      highestBalanceCustomer: [...owingCustomers].sort((a, b) => b.balance - a.balance)[0],
      todaySalesCount: today.salesCount,
      todayCashReceived: today.cashReceived,
      todayCreditGiven: today.creditGiven,
      todayTotalSales: today.totalSales,
      periodStats,
      updateShopProfile,
      syncNow: () => sync(),
      adjustProductStock,
      addProduct,
      acceptRestockSuggestion,
      editRestockSuggestionQty,
      dismissRestockSuggestion,
      recordCustomerPayment,
      addCustomer,
      sendSmsReminder,
      remindAllCustomers,
      completeSale,
    }
  }, [
    state,
    queue,
    token,
    failedCount,
    isSyncing,
    register,
    signIn,
    signOut,
    sync,
    updateShopProfile,
    adjustProductStock,
    addProduct,
    acceptRestockSuggestion,
    editRestockSuggestionQty,
    dismissRestockSuggestion,
    recordCustomerPayment,
    addCustomer,
    sendSmsReminder,
    remindAllCustomers,
    completeSale,
  ])

  return <TradeBookContext.Provider value={value}>{children}</TradeBookContext.Provider>
}

export function useTradeBook() {
  const ctx = useContext(TradeBookContext)
  if (!ctx) {
    throw new Error('useTradeBook must be used inside TradeBookProvider')
  }
  return ctx
}
