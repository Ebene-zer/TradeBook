import { Fragment, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { icons } from '@/assets/icons'
import { MobileShell } from '@/components/layout/MobileShell'
import { TaskHeader } from '@/components/layout/TaskHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { formatCedis, useTradeBook } from '@/context/TradeBookContext'
import { useOnline } from '@/lib/useOnline'
import { cn } from '@/lib/utils'

type PaymentMode = 'cash' | 'partial' | 'credit'

export function RecordSalePage() {
  const navigate = useNavigate()
  const { products, customers, completeSale } = useTradeBook()

  const [search, setSearch] = useState('')
  const online = useOnline()
  const [cart, setCart] = useState<Array<{ productId: string; qty: number }>>([])
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash')
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    customers[0]?.id ?? '',
  )
  const [paidNowInput, setPaidNowInput] = useState<string>('')
  const [showAddPicker, setShowAddPicker] = useState(false)

  const cartLines = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId)
          return product ? { ...item, product } : null
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, products],
  )

  const totalUnits = cartLines.reduce((sum, l) => sum + l.qty, 0)
  const saleTotal = cartLines.reduce(
    (sum, l) => sum + l.product.price * l.qty,
    0,
  )

  const parsedPaidNow =
    paymentMode === 'cash'
      ? saleTotal
      : paymentMode === 'credit'
        ? 0
        : Math.min(
            saleTotal,
            Math.max(0, Number.parseFloat(paidNowInput) || 0),
          )
  const addedToCredit = Math.max(0, saleTotal - parsedPaidNow)

  const searchMatches = search.trim()
    ? products.filter((p) =>
        p.name.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : []

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, qty: item.qty + delta }
            : item,
        )
        .filter((item) => item.qty > 0),
    )
  }

  const addProductToCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId)
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: i.qty + 1 } : i,
        )
      }
      return [...prev, { productId, qty: 1 }]
    })
    setSearch('')
    setShowAddPicker(false)
  }

  const handleCompleteSale = () => {
    if (cartLines.length === 0) {
      toast.error('Add at least one item to record a sale')
      return
    }
    const shortLine = cartLines.find((l) => l.qty > l.product.qty)
    if (shortLine) {
      toast.error(
        `Only ${shortLine.product.qty} ${shortLine.product.unitLabel} of ${shortLine.product.name} in stock`,
      )
      return
    }
    if (addedToCredit > 0 && !customers.some((c) => c.id === selectedCustomerId)) {
      toast.error('Choose a customer for credit or part-paid sales')
      return
    }
    completeSale({
      items: cartLines.map((l) => ({ productId: l.productId, qty: l.qty })),
      paymentMode,
      customerId: paymentMode === 'cash' ? undefined : selectedCustomerId,
      paidNow: parsedPaidNow,
    })
    toast.success(
      online
        ? `Sale recorded (${formatCedis(saleTotal)})`
        : `Sale saved offline (${formatCedis(saleTotal)}). It will sync when you're back online.`,
    )
    navigate('/')
  }

  return (
    <MobileShell>
      <TaskHeader
        backTo="/"
        title="Record Sale"
        subtitle="Step 1 of 2 · Items & Payment"
        rightSlot={
          <Badge
            className={cn(
              'gap-1 rounded-full border-0 px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px]',
              online ? 'bg-[#bdffde] text-[#00543b]' : 'bg-[#ffede3] text-[#904d00]',
            )}
          >
            <img
              src={online ? icons.cloudDone : icons.cloudOff}
              alt=""
              className="size-4"
              aria-hidden="true"
            />
            <span>{online ? 'Online' : 'Offline'}</span>
          </Badge>
        }
      />

      <main className="flex flex-col gap-6 p-4 pb-36">
        {/* Search & Selected Items */}
        <section className="flex flex-col gap-3">
          <div className="relative">
            <div className="flex items-center gap-2 rounded-[20px] border border-[#bec9c1] bg-white px-[17px] py-[13px]">
              <img
                src={icons.search}
                alt=""
                className="h-5 w-[18.38px] shrink-0"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products (e.g. Rice, Oil)..."
                aria-label="Search products"
                className="h-5 border-0 bg-transparent p-0 text-[14px] tracking-[0.1px] text-[#181d1a] shadow-none placeholder:text-[#3f4943] focus-visible:ring-0"
              />
            </div>

            {searchMatches.length > 0 && (
              <Card className="absolute right-0 left-0 z-10 mt-1 gap-0 overflow-hidden rounded-[16px] border-[#bec9c1] bg-white p-0 shadow-md">
                {searchMatches.map((p, idx) => (
                  <Fragment key={p.id}>
                    {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                    <button
                      type="button"
                      onClick={() => addProductToCart(p.id)}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#f1f5f0]"
                    >
                      <span className="font-display text-[14px] font-bold text-[#181d1a]">
                        {p.name}
                      </span>
                      <span className="text-[13px] font-semibold text-[#00543b]">
                        {formatCedis(p.price)}
                      </span>
                    </button>
                  </Fragment>
                ))}
              </Card>
            )}
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
              Selected Items ({cartLines.length})
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowAddPicker(true)}
              className="h-auto p-0 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#00543b] hover:bg-transparent hover:underline"
            >
              + Add Item
            </Button>
          </div>

          <Card className="gap-0 overflow-hidden rounded-[20px] border-[#bec9c1] bg-white p-0 shadow-none">
            {cartLines.map(({ product, qty }, idx) => (
              <Fragment key={product.id}>
                {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                      {product.name}
                    </span>
                    <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                      {formatCedis(product.price)} each · {product.qty} left
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      onClick={() => updateQty(product.id, -1)}
                      aria-label={`Decrease quantity of ${product.name}`}
                      className="size-9 rounded-full bg-[#ebefea] font-display text-[16px] font-bold text-[#181d1a] hover:bg-[#dde3dc]"
                    >
                      −
                    </Button>
                    <span className="w-6 text-center font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                      {qty}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => updateQty(product.id, 1)}
                      aria-label={`Increase quantity of ${product.name}`}
                      className="size-9 rounded-full bg-[#bdffde] font-display text-[16px] font-bold text-[#00543b] hover:bg-[#a6f5cd] hover:text-[#00543b]"
                    >
                      +
                    </Button>
                  </div>
                </div>
              </Fragment>
            ))}
          </Card>
        </section>

        {/* Payment Method */}
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
            How is the customer paying?
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'cash', label: 'Full Cash' },
                { id: 'partial', label: 'Partial' },
                { id: 'credit', label: 'Full Credit' },
              ] as const
            ).map((opt) => {
              const active = paymentMode === opt.id
              return (
                <Button
                  key={opt.id}
                  type="button"
                  variant="outline"
                  onClick={() => setPaymentMode(opt.id)}
                  className={cn(
                    'min-h-[48px] rounded-[20px] text-[14px] leading-[20px] font-semibold tracking-[0.1px] shadow-none',
                    active
                      ? opt.id === 'cash'
                        ? 'border-2 border-[#00543b] bg-[#bdffde] text-[#00543b] hover:bg-[#bdffde]'
                        : 'border-2 border-[#904d00] bg-[#ffede3] text-[#904d00] hover:bg-[#ffede3]'
                      : 'border border-[#bec9c1] bg-white text-[#181d1a] hover:bg-[#f1f5f0]',
                  )}
                >
                  {opt.label}
                </Button>
              )
            })}
          </div>

          {paymentMode !== 'cash' && (
            <Card className="gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-[17px] shadow-none">
              <div className="flex flex-col gap-1">
                <Label className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#904d00]">
                  Customer (Required for Credit)
                </Label>
                <Select
                  value={selectedCustomerId}
                  onValueChange={setSelectedCustomerId}
                >
                  <SelectTrigger
                    hideChevron
                    className="h-auto w-full rounded-[16px] border-[#bec9c1] bg-white p-[13px] font-display text-[16px] leading-[22px] font-bold text-[#181d1a] shadow-none"
                  >
                    <SelectValue placeholder="Choose a customer" />
                    <img
                      src={icons.chevronDown}
                      alt=""
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} · {c.phone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="paid-now-input"
                    className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#3f4943]"
                  >
                    Paid Now
                  </Label>
                  <div className="flex items-center rounded-[16px] border border-[#bec9c1] bg-white px-[13px] py-[10px]">
                    <span className="font-display text-[16px] leading-[22px] font-bold text-[#00543b]">
                      GH₵&nbsp;
                    </span>
                    {paymentMode === 'credit' ? (
                      <span className="font-display text-[16px] leading-[22px] font-bold text-[#00543b]">
                        0.00
                      </span>
                    ) : (
                      <Input
                        id="paid-now-input"
                        type="number"
                        step="0.01"
                        min={0}
                        max={saleTotal}
                        value={paidNowInput}
                        onChange={(e) => setPaidNowInput(e.target.value)}
                        className="h-[22px] border-0 bg-transparent p-0 font-display text-[16px] leading-[22px] font-bold text-[#00543b] shadow-none focus-visible:ring-0"
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#3f4943]">
                    Added to Credit
                  </span>
                  <div className="rounded-[16px] border border-[#bec9c1] bg-white px-[13px] py-[10px]">
                    <span className="font-display text-[16px] leading-[22px] font-bold text-[#904d00]">
                      {formatCedis(addedToCredit)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </section>
      </main>

      {/* Sticky Checkout Footer */}
      <footer className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-[448px] -translate-x-1/2 flex-col gap-3 border-t border-[#bec9c1] bg-white px-4 pt-[13px] pb-3">
        <div className="flex items-center justify-between">
          <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
            Sale Total ({totalUnits} items)
          </span>
          <span className="font-display text-[24px] leading-[30px] font-bold tracking-[-0.2px] text-[#181d1a]">
            {formatCedis(saleTotal)}
          </span>
        </div>

        <Button
          type="button"
          onClick={handleCompleteSale}
          className="min-h-[48px] w-full gap-2 rounded-full bg-[#00543b] px-6 py-[14px] text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#004530]"
        >
          <img
            src={icons.checkCircleWhite}
            alt=""
            className="size-5"
            aria-hidden="true"
          />
          <span>Complete Sale</span>
        </Button>
      </footer>

      {/* Add Item Picker Dialog */}
      <Dialog open={showAddPicker} onOpenChange={setShowAddPicker}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Product to Sale</DialogTitle>
            <DialogDescription>
              Tap any item to add 1 unit to the current sale.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addProductToCart(p.id)}
                className="flex items-center justify-between rounded-[16px] border border-[#bec9c1] bg-[#f7faf5] px-4 py-3 text-left hover:bg-[#ebefea]"
              >
                <div>
                  <p className="font-display text-[15px] font-bold text-[#181d1a]">
                    {p.name}
                  </p>
                  <p className="text-[13px] text-[#3f4943]">{p.qty} in stock</p>
                </div>
                <span className="font-display text-[15px] font-bold text-[#00543b]">
                  {formatCedis(p.price)}
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </MobileShell>
  )
}
