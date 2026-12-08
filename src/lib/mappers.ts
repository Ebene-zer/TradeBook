import type {
  CreditCustomer,
  Product,
  ProductCategory,
  RestockSuggestion,
  SaleTransaction,
} from '@/context/TradeBookContext'

// ── Shapes returned by tradebook-server (Decimals arrive as strings) ──

export interface ServerUser {
  id: string
  phone: string
  name: string | null
  businesses?: Array<{ id: string; name: string; location: string | null }>
}

export interface ServerBusiness {
  id: string
  name: string
  location: string | null
  phone: string | null
  currency: string
}

export interface ServerProduct {
  id: string
  name: string
  category: string | null
  unit: string
  sellingPrice: string
  quantityOnHand: string
  lowStockThreshold: string | null
}

export interface ServerCustomer {
  id: string
  name: string
  phone: string | null
  balance: number
  openCredits: number
  lastSmsAt: string | null
}

interface ServerSale {
  id: string
  totalAmount: string
  amountPaid: string
  creditAmount: string
  paymentStatus: 'PAID' | 'PARTIAL' | 'CREDIT'
  saleDate: string
  customer: { id: string; name: string } | null
  items: Array<{ quantity: string; product: { name: string } }>
}

interface ServerRepayment {
  id: string
  amount: string
  paymentDate: string
  creditTransaction: { customer: { id: string; name: string } }
}

export interface ServerActivity {
  sales: ServerSale[]
  repayments: ServerRepayment[]
}

export interface ServerSuggestion {
  productId: string
  productName: string
  unit: string
  quantityOnHand: number
  perDay: number
  suggestedQuantity: number
  explanation: string
}

// ── Phone helpers (server stores E.164, UI shows local format) ──

/** "+233248103340" → "024 810 3340" */
export function displayPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const m = /^\+233(\d{2})(\d{3})(\d{4})$/.exec(phone)
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : phone
}

/** Same rules as the server: accepts 024…, 233…, +233… with spaces/dashes. */
export function isValidPhone(input: string): boolean {
  const raw = input.replace(/[\s\-().]/g, '')
  return /^0\d{9}$/.test(raw) || /^233\d{9}$/.test(raw) || /^\+(233\d{9}|(?!233)\d{9,15})$/.test(raw)
}

// ── Mappers ──

const CATEGORIES: ProductCategory[] = ['Grains & Oil', 'Beverages', 'Pantry', 'Other']

export function mapProduct(p: ServerProduct): Product {
  return {
    id: p.id,
    name: p.name,
    price: Number(p.sellingPrice),
    qty: Number(p.quantityOnHand),
    minQty: Number(p.lowStockThreshold ?? 0),
    category: CATEGORIES.includes(p.category as ProductCategory)
      ? (p.category as ProductCategory)
      : 'Other',
    unitLabel: p.unit,
  }
}

export function mapCustomer(c: ServerCustomer): CreditCustomer {
  const sentToday =
    !!c.lastSmsAt && new Date(c.lastSmsAt).toDateString() === new Date().toDateString()
  return {
    id: c.id,
    name: c.name,
    phone: displayPhone(c.phone),
    note:
      c.balance > 0
        ? `${c.openCredits} credit${c.openCredits === 1 ? '' : 's'}`
        : 'No balance',
    balance: c.balance,
    smsSent: sentToday,
  }
}

export function mapSuggestion(
  s: ServerSuggestion,
  status: RestockSuggestion['status'],
): RestockSuggestion {
  return {
    id: s.productId,
    productId: s.productId,
    productName: s.productName,
    stockInfo:
      `${s.quantityOnHand} ${s.unit} left` + (s.perDay > 0 ? ` · Sells ~${s.perDay}/day` : ''),
    suggestedQty: s.suggestedQuantity,
    unit: s.unit,
    reason: `Why: ${s.explanation}`,
    status,
  }
}

export function mapActivity(
  activity: ServerActivity,
  formatTime: (d: Date) => string,
  periodOf: (iso: string) => SaleTransaction['period'],
): SaleTransaction[] {
  const sales: SaleTransaction[] = activity.sales.map((s) => {
    const kind =
      s.paymentStatus === 'PAID' ? 'paid' : s.paymentStatus === 'PARTIAL' ? 'partial' : 'credit'
    const items = s.items
      .map((i) => `${Number(i.quantity)}x ${i.product.name.split(' (')[0]}`)
      .join(', ')
    return {
      id: s.id,
      customerName: s.customer?.name ?? 'Walk-in Sale',
      summary: `${items} · ${kind === 'paid' ? 'Cash' : kind === 'partial' ? 'Partial' : 'Credit'}`,
      amount: Number(s.totalAmount),
      paid: Number(s.amountPaid),
      credit: Number(s.creditAmount),
      kind,
      date: s.saleDate,
      time: formatTime(new Date(s.saleDate)),
      synced: true,
      period: periodOf(s.saleDate),
    }
  })

  // A payment spread across several credits is stored as several rows: show it as one.
  const grouped = new Map<string, SaleTransaction>()
  for (const r of activity.repayments) {
    const customer = r.creditTransaction.customer
    const key = `${customer.id}|${r.paymentDate}`
    const existing = grouped.get(key)
    if (existing) {
      existing.amount += Number(r.amount)
      existing.paid += Number(r.amount)
      continue
    }
    grouped.set(key, {
      id: r.id,
      customerName: customer.name,
      summary: 'Repayment',
      amount: Number(r.amount),
      paid: Number(r.amount),
      credit: 0,
      isPositiveInflow: true,
      kind: 'repayment',
      date: r.paymentDate,
      time: formatTime(new Date(r.paymentDate)),
      synced: true,
      period: periodOf(r.paymentDate),
    })
  }

  return [...sales, ...grouped.values()].sort((a, b) => b.date.localeCompare(a.date))
}
