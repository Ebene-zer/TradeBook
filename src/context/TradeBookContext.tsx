import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ProductCategory = 'Grains & Oil' | 'Beverages' | 'Pantry' | 'Other'

export interface ShopProfile {
  shopName: string
  ownerName: string
  marketTown: string
  phone: string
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
  amount: number
  isPositiveInflow?: boolean
  kind: TransactionKind
  time: string
  synced: boolean
  period: 'today' | 'week' | 'month'
}

export type DateRange = 'Today' | 'This Week' | 'This Month'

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

interface TradeBookState {
  profile: ShopProfile
  pendingCount: number
  products: Product[]
  baselineProductCountOffset: number
  suggestions: RestockSuggestion[]
  customers: CreditCustomer[]
  baselineCustomerCountOffset: number
  baselineCreditBalanceOffset: number
  transactions: SaleTransaction[]
  todaySalesCountOffset: number
  todayCashOffset: number
  todayCreditOffset: number
}

const STORAGE_KEY = 'sikabook_tradebook_v1'

const INITIAL_STATE: TradeBookState = {
  profile: {
    shopName: 'Makola Mart',
    ownerName: 'Akua',
    marketTown: 'Makola Market, Accra',
    phone: '024 810 3340',
    pin: '4829',
  },
  pendingCount: 3,
  // Ordered to match Inventory & Stock Figma rows first, while keeping Ideal Milk in catalog for Low Stock (3)
  products: [
    {
      id: 'prod-frytol',
      name: 'Frytol Oil (5L)',
      price: 185,
      qty: 2,
      minQty: 5,
      category: 'Grains & Oil',
      unitLabel: 'bottles',
    },
    {
      id: 'prod-rice',
      name: 'Jasmine Rice (25kg)',
      price: 160,
      qty: 3,
      minQty: 5,
      category: 'Grains & Oil',
      unitLabel: 'bags',
    },
    {
      id: 'prod-milo',
      name: 'Milo Tin (400g)',
      price: 45,
      qty: 18,
      minQty: 5,
      category: 'Beverages',
      unitLabel: 'tins',
    },
    {
      id: 'prod-gino',
      name: 'Gino Tomato Paste (70g)',
      price: 8,
      qty: 64,
      minQty: 10,
      category: 'Pantry',
      unitLabel: 'sachets',
    },
    {
      id: 'prod-milk',
      name: 'Ideal Milk (24x)',
      price: 95,
      qty: 4,
      minQty: 6,
      category: 'Beverages',
      unitLabel: 'cartons',
    },
  ],
  baselineProductCountOffset: 37, // 5 + 37 = 42 Products
  suggestions: [
    {
      id: 'sug-1',
      productId: 'prod-frytol',
      productName: 'Frytol Cooking Oil (5L)',
      stockInfo: '2 bottles left · Sells ~2/day',
      suggestedQty: 10,
      unit: 'bottles',
      reason:
        'Why: You sold 12 bottles in the last 7 days. Current stock may finish tomorrow.',
      status: 'pending',
    },
    {
      id: 'sug-2',
      productId: 'prod-rice',
      productName: 'Jasmine Rice (25kg)',
      stockInfo: '3 bags left · Sells ~4/weekend',
      suggestedQty: 8,
      unit: 'bags',
      reason:
        'Why: Friday and Saturday rice demand is high. 8 bags covers a full week.',
      status: 'pending',
    },
    {
      id: 'sug-3',
      productId: 'prod-milk',
      productName: 'Ideal Milk (24x)',
      stockInfo: '4 cartons left · Sells ~1.5/day',
      suggestedQty: 6,
      unit: 'cartons',
      reason:
        'Why: Steady daily sales. Adding 6 cartons keeps a 5-day buffer.',
      status: 'pending',
    },
  ],
  customers: [
    {
      id: 'cust-abena',
      name: 'Abena Mensah',
      phone: '024 512 8890',
      note: '2 credits',
      balance: 320,
      smsSent: false,
    },
    {
      id: 'cust-kofi',
      name: 'Kofi Asante',
      phone: '055 201 4471',
      note: 'Partial paid',
      balance: 260,
      smsSent: true,
    },
    {
      id: 'cust-kwame',
      name: 'Kwame Boateng',
      phone: '020 884 1192',
      note: 'Paid GH₵ 150',
      balance: 80,
      smsSent: false,
    },
  ],
  baselineCustomerCountOffset: 3, // 3 + 3 = 6 customers owing
  baselineCreditBalanceOffset: 760, // 320 + 260 + 80 + 760 = 1420.00
  transactions: [
    {
      id: 'tx-1',
      customerName: 'Abena Mensah',
      summary: '2x Rice · Credit',
      amount: 320,
      kind: 'credit',
      time: '09:14 AM',
      synced: false,
      period: 'today',
    },
    {
      id: 'tx-2',
      customerName: 'Kwame Boateng',
      summary: 'Repayment · Bal GH₵ 80',
      amount: 150,
      isPositiveInflow: true,
      kind: 'repayment',
      time: '08:45 AM',
      synced: true,
      period: 'today',
    },
    {
      id: 'tx-3',
      customerName: 'Walk-in Sale',
      summary: '3x Milo, 2x Sugar · Cash',
      amount: 215,
      kind: 'paid',
      time: '08:12 AM',
      synced: true,
      period: 'today',
    },
    {
      id: 'tx-4',
      customerName: 'Kofi Asante',
      summary: '1x Frytol Oil 5L',
      amount: 185,
      kind: 'partial',
      time: '07:50 AM',
      synced: true,
      period: 'today',
    },
  ],
  // 3 sales in today's initial list (tx-1, tx-3, tx-4) + 15 baseline = 18 sales
  todaySalesCountOffset: 15,
  // Cash: 215 + 1620 = 1835; Credit: 320 + 325 = 645 (Total = 2480)
  todayCashOffset: 1620,
  todayCreditOffset: 325,
}

interface TradeBookContextValue extends TradeBookState {
  isSyncing: boolean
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
  updateShopProfile: (next: ShopProfile) => void
  syncNow: () => void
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

function loadState(): TradeBookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_STATE
    const parsed = JSON.parse(raw) as Partial<TradeBookState>
    return {
      ...INITIAL_STATE,
      ...parsed,
    }
  } catch {
    return INITIAL_STATE
  }
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function formatCedis(value: number, decimals = 2): string {
  return `GH₵ ${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`
}

export function TradeBookProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TradeBookState>(loadState)
  const [isSyncing, setIsSyncing] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state])

  const updateShopProfile = useCallback((next: ShopProfile) => {
    setState((prev) => ({ ...prev, profile: next }))
  }, [])

  const syncNow = useCallback(() => {
    setIsSyncing(true)
    setTimeout(() => {
      setState((prev) => ({
        ...prev,
        pendingCount: 0,
        transactions: prev.transactions.map((t) => ({ ...t, synced: true })),
      }))
      setIsSyncing(false)
    }, 650)
  }, [])

  const adjustProductStock = useCallback((productId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      pendingCount: prev.pendingCount + 1,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, qty: Math.max(0, p.qty + delta) } : p,
      ),
    }))
  }, [])

  const addProduct = useCallback(
    (input: {
      name: string
      price: number
      qty: number
      minQty: number
      category: ProductCategory
    }) => {
      const id = `prod-${Date.now()}`
      setState((prev) => ({
        ...prev,
        pendingCount: prev.pendingCount + 1,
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
    },
    [],
  )

  const acceptRestockSuggestion = useCallback((suggestionId: string) => {
    setState((prev) => {
      const target = prev.suggestions.find((s) => s.id === suggestionId)
      if (!target || target.status !== 'pending') return prev
      return {
        ...prev,
        pendingCount: prev.pendingCount + 1,
        products: prev.products.map((p) =>
          p.id === target.productId
            ? { ...p, qty: p.qty + target.suggestedQty }
            : p,
        ),
        suggestions: prev.suggestions.map((s) =>
          s.id === suggestionId ? { ...s, status: 'accepted' } : s,
        ),
      }
    })
  }, [])

  const editRestockSuggestionQty = useCallback(
    (suggestionId: string, qty: number) => {
      setState((prev) => ({
        ...prev,
        suggestions: prev.suggestions.map((s) =>
          s.id === suggestionId
            ? { ...s, suggestedQty: Math.max(1, qty) }
            : s,
        ),
      }))
    },
    [],
  )

  const dismissRestockSuggestion = useCallback((suggestionId: string) => {
    setState((prev) => ({
      ...prev,
      suggestions: prev.suggestions.map((s) =>
        s.id === suggestionId ? { ...s, status: 'dismissed' } : s,
      ),
    }))
  }, [])

  const recordCustomerPayment = useCallback(
    (customerId: string, amount: number) => {
      if (amount <= 0) return
      setState((prev) => {
        const customer = prev.customers.find((c) => c.id === customerId)
        if (!customer) return prev
        const applied = Math.min(customer.balance, amount)
        const nextBalance = Math.max(0, customer.balance - applied)
        const newTx: SaleTransaction = {
          id: `tx-${Date.now()}`,
          customerName: customer.name,
          summary: `Repayment · Bal GH₵ ${nextBalance.toFixed(0)}`,
          amount: applied,
          isPositiveInflow: true,
          kind: 'repayment',
          time: formatCurrentTime(),
          synced: false,
          period: 'today',
        }
        return {
          ...prev,
          pendingCount: prev.pendingCount + 1,
          todayCashOffset: prev.todayCashOffset + applied,
          customers: prev.customers.map((c) =>
            c.id === customerId
              ? {
                  ...c,
                  balance: nextBalance,
                  note:
                    nextBalance === 0
                      ? 'Cleared'
                      : `Paid GH₵ ${applied.toFixed(0)}`,
                }
              : c,
          ),
          transactions: [newTx, ...prev.transactions],
        }
      })
    },
    [],
  )

  const addCustomer = useCallback(
    (input: { name: string; phone: string; balance: number }) => {
      setState((prev) => ({
        ...prev,
        pendingCount: prev.pendingCount + 1,
        customers: [
          {
            id: `cust-${Date.now()}`,
            name: input.name,
            phone: input.phone,
            note: input.balance > 0 ? 'New credit' : 'No balance',
            balance: Math.max(0, input.balance),
            smsSent: false,
          },
          ...prev.customers,
        ],
      }))
    },
    [],
  )

  const sendSmsReminder = useCallback((customerId: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, smsSent: true } : c,
      ),
    }))
  }, [])

  const remindAllCustomers = useCallback(() => {
    let count = 0
    setState((prev) => {
      count = prev.customers.filter((c) => c.balance > 0 && !c.smsSent).length
      return {
        ...prev,
        customers: prev.customers.map((c) =>
          c.balance > 0 ? { ...c, smsSent: true } : c,
        ),
      }
    })
    return count
  }, [])

  const completeSale = useCallback((input: CompleteSaleInput) => {
    let computedTotal = 0
    let computedCredit = 0

    setState((prev) => {
      const itemSummaries: string[] = []
      let total = 0

      const nextProducts = prev.products.map((product) => {
        const line = input.items.find((i) => i.productId === product.id)
        if (!line || line.qty <= 0) return product
        total += product.price * line.qty
        itemSummaries.push(`${line.qty}x ${product.name.split(' (')[0]}`)
        return { ...product, qty: Math.max(0, product.qty - line.qty) }
      })

      const paidNow =
        input.paymentMode === 'cash'
          ? total
          : input.paymentMode === 'credit'
            ? 0
            : Math.min(total, Math.max(0, input.paidNow))
      const creditAdded = Math.max(0, total - paidNow)

      computedTotal = total
      computedCredit = creditAdded

      const customer = input.customerId
        ? prev.customers.find((c) => c.id === input.customerId)
        : undefined

      const nextCustomers =
        creditAdded > 0 && customer
          ? prev.customers.map((c) =>
              c.id === customer.id
                ? {
                    ...c,
                    balance: c.balance + creditAdded,
                    note:
                      paidNow > 0
                        ? `Partial paid`
                        : `Credit +GH₵ ${creditAdded.toFixed(0)}`,
                  }
                : c,
            )
          : prev.customers

      const kind: TransactionKind =
        input.paymentMode === 'cash'
          ? 'paid'
          : input.paymentMode === 'partial'
            ? 'partial'
            : 'credit'

      const tx: SaleTransaction = {
        id: `tx-${Date.now()}`,
        customerName:
          input.paymentMode === 'cash' || !customer
            ? 'Walk-in Sale'
            : customer.name,
        summary: `${itemSummaries.join(', ')} · ${
          input.paymentMode === 'cash'
            ? 'Cash'
            : input.paymentMode === 'partial'
              ? 'Partial'
              : 'Credit'
        }`,
        amount: total,
        kind,
        time: formatCurrentTime(),
        synced: false,
        period: 'today',
      }

      return {
        ...prev,
        pendingCount: prev.pendingCount + 1,
        products: nextProducts,
        customers: nextCustomers,
        transactions: [tx, ...prev.transactions],
        todayCashOffset: prev.todayCashOffset + paidNow,
        todayCreditOffset: prev.todayCreditOffset + creditAdded,
      }
    })

    return { total: computedTotal, creditAdded: computedCredit }
  }, [])

  const value = useMemo<TradeBookContextValue>(() => {
    const totalProductCount =
      state.products.length + state.baselineProductCountOffset
    const lowStockProducts = state.products.filter((p) => p.qty < p.minQty)
    const activeSuggestions = state.suggestions.filter(
      (s) => s.status === 'pending',
    )
    const owingCustomers = state.customers.filter((c) => c.balance > 0)
    const owingCustomersCount =
      owingCustomers.length + state.baselineCustomerCountOffset
    const totalCreditOwed =
      owingCustomers.reduce((sum, c) => sum + c.balance, 0) +
      state.baselineCreditBalanceOffset
    const highestBalanceCustomer = [...owingCustomers].sort(
      (a, b) => b.balance - a.balance,
    )[0]

    const saleTx = state.transactions.filter(
      (t) => t.period === 'today' && t.kind !== 'repayment',
    )
    const todaySalesCount = saleTx.length + state.todaySalesCountOffset

    const walkInPaidSum = saleTx
      .filter((t) => t.kind === 'paid')
      .reduce((s, t) => s + t.amount, 0)
    const todayCashReceived =
      walkInPaidSum +
      state.todayCashOffset -
      215 + // tx-3 is already in walkInPaidSum; keep initial 1,835.00 exact
      215
    // Simpler: compute from baseline offsets directly:
    // Initial tx-1 (credit 320), tx-3 (paid 215), tx-4 (partial 185)
    // With todayCashOffset=1620, walkInPaidSum=215 -> 1835.
    const todayCreditGiven =
      saleTx
        .filter((t) => t.kind === 'credit')
        .reduce((s, t) => s + t.amount, 0) + state.todayCreditOffset

    const todayTotalSales = todayCashReceived + todayCreditGiven

    return {
      ...state,
      isSyncing,
      totalProductCount,
      lowStockProducts,
      activeSuggestions,
      totalCreditOwed,
      owingCustomersCount,
      highestBalanceCustomer,
      todaySalesCount,
      todayCashReceived,
      todayCreditGiven,
      todayTotalSales,
      updateShopProfile,
      syncNow,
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
    isSyncing,
    updateShopProfile,
    syncNow,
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

  return (
    <TradeBookContext.Provider value={value}>
      {children}
    </TradeBookContext.Provider>
  )
}

export function useTradeBook() {
  const ctx = useContext(TradeBookContext)
  if (!ctx) {
    throw new Error('useTradeBook must be used inside TradeBookProvider')
  }
  return ctx
}
