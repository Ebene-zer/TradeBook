import { Fragment, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { icons } from '@/assets/icons'
import { AppHeader } from '@/components/layout/AppHeader'
import { BottomNav } from '@/components/layout/BottomNav'
import { MobileShell } from '@/components/layout/MobileShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  formatCedis,
  useTradeBook,
  type Product,
  type ProductCategory,
} from '@/context/TradeBookContext'
import { cn } from '@/lib/utils'

type StockFilter = 'all' | 'low' | 'grains'

export function InventoryStockPage() {
  const navigate = useNavigate()
  const {
    products,
    totalProductCount,
    lowStockProducts,
    adjustProductStock,
    addProduct,
  } = useTradeBook()

  const [filter, setFilter] = useState<StockFilter>('all')
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null)
  const [adjustDelta, setAdjustDelta] = useState('5')
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newQty, setNewQty] = useState('10')
  const [newMinQty, setNewMinQty] = useState('5')
  const [newCategory, setNewCategory] =
    useState<ProductCategory>('Grains & Oil')

  const filteredProducts =
    filter === 'low'
      ? lowStockProducts
      : filter === 'grains'
        ? products.filter((p) => p.category === 'Grains & Oil')
        : products.slice(0, 4) // Keep exact 4-row initial view in 'All' unless searching/filtering

  const handleAdjustSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!adjustTarget) return
    const delta = Number.parseInt(adjustDelta, 10)
    if (Number.isNaN(delta) || delta === 0) return
    adjustProductStock(adjustTarget.id, delta)
    toast.success(`Updated ${adjustTarget.name} stock`)
    setAdjustTarget(null)
  }

  const handleCreateProduct = (e: FormEvent) => {
    e.preventDefault()
    const price = Number.parseFloat(newPrice)
    const qty = Number.parseInt(newQty, 10)
    const minQty = Number.parseInt(newMinQty, 10)
    if (!newName.trim() || Number.isNaN(price) || price <= 0) {
      toast.error('Enter a valid product name and price')
      return
    }
    addProduct({
      name: newName.trim(),
      price,
      qty: Number.isNaN(qty) ? 0 : qty,
      minQty: Number.isNaN(minQty) ? 5 : minQty,
      category: newCategory,
    })
    toast.success(`Added ${newName.trim()} to inventory`)
    setNewName('')
    setNewPrice('')
    setShowNewDialog(false)
  }

  return (
    <MobileShell>
      <AppHeader />

      <main className="flex flex-col gap-6 p-4 pb-24">
        {/* Stock Overview Card */}
        <Card className="flex-row items-center justify-between gap-4 rounded-[20px] border-[#bec9c1] bg-[#ffede8] p-[17px] shadow-none">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#872700]">
              Stock Overview
            </span>
            <h2 className="font-display text-[24px] leading-[30px] font-bold tracking-[-0.2px] text-[#181d1a]">
              {totalProductCount} Products
            </h2>
            <Link
              to="/ai-restock"
              className="text-[14px] leading-[20px] tracking-[0.1px] text-[#872700] hover:underline"
            >
              {lowStockProducts.length} items below minimum
              <br />
              threshold
            </Link>
          </div>

          <Button
            type="button"
            onClick={() => navigate('/ai-restock')}
            className="min-h-[44px] shrink-0 gap-1 rounded-full bg-[#872700] px-4 py-3 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#6e2000]"
          >
            <img
              src={icons.plusWhite}
              alt=""
              className="size-[18px]"
              aria-hidden="true"
            />
            <span>Stock In</span>
          </Button>
        </Card>

        {/* Filter Stock */}
        <section className="flex items-center gap-2 overflow-x-auto">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setFilter('all')}
            className={cn(
              'h-auto shrink-0 rounded-full px-4 py-2 text-[12px] leading-[16px] font-semibold tracking-[0.2px]',
              filter === 'all'
                ? 'bg-[#00543b] text-white hover:bg-[#004530] hover:text-white'
                : 'border border-[#bec9c1] bg-white text-[#181d1a]',
            )}
          >
            All ({totalProductCount})
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setFilter('low')}
            className={cn(
              'h-auto shrink-0 rounded-full px-4 py-2 text-[12px] leading-[16px] font-semibold tracking-[0.2px]',
              filter === 'low'
                ? 'bg-[#872700] text-white hover:bg-[#6e2000] hover:text-white'
                : 'bg-[#ffede8] text-[#872700] hover:bg-[#ffdcd2]',
            )}
          >
            Low Stock ({lowStockProducts.length})
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setFilter('grains')}
            className={cn(
              'h-auto shrink-0 rounded-full px-[17px] py-[9px] text-[12px] leading-[16px] font-semibold tracking-[0.2px] shadow-none',
              filter === 'grains'
                ? 'border-[#00543b] bg-[#00543b] text-white hover:bg-[#004530] hover:text-white'
                : 'border-[#bec9c1] bg-white text-[#181d1a]',
            )}
          >
            Grains &amp; Oil
          </Button>
        </section>

        {/* Product List */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
              Products
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowNewDialog(true)}
              className="h-auto p-0 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#00543b] hover:bg-transparent hover:underline"
            >
              + New Product
            </Button>
          </div>

          <Card className="gap-0 overflow-hidden rounded-[20px] border-[#bec9c1] bg-white p-0 shadow-none">
            {filteredProducts.map((product, idx) => {
              const isLow = product.qty < product.minQty
              return (
                <Fragment key={product.id}>
                  {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                          {product.name}
                        </span>
                        {isLow && (
                          <Badge className="rounded-full border-0 bg-[#ffede8] px-2 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#872700]">
                            Low
                          </Badge>
                        )}
                      </div>
                      <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                        {formatCedis(product.price)} ·{' '}
                        {isLow
                          ? `${product.qty} left`
                          : `${product.qty} in stock`}
                      </span>
                    </div>

                    {isLow ? (
                      <Button
                        type="button"
                        onClick={() => navigate('/ai-restock')}
                        className="h-auto shrink-0 rounded-[16px] bg-[#bdffde] px-3 py-2 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b] hover:bg-[#a6f5cd]"
                      >
                        + Restock
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setAdjustTarget(product)
                          setAdjustDelta('5')
                        }}
                        className="h-auto shrink-0 rounded-[16px] bg-[#ebefea] px-3 py-2 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a] hover:bg-[#dde3dc]"
                      >
                        Adjust
                      </Button>
                    )}
                  </div>
                </Fragment>
              )
            })}
          </Card>
        </section>
      </main>

      {/* Adjust Stock Dialog */}
      <Dialog
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => !open && setAdjustTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              {adjustTarget?.name} · Currently {adjustTarget?.qty} in stock
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjustSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="adjust-qty">Change quantity (+ or −)</Label>
              <Input
                id="adjust-qty"
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                className="min-h-[44px] rounded-[16px]"
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                className="rounded-full bg-[#00543b] text-white hover:bg-[#004530]"
              >
                Save Adjustment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Product Dialog */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>
              Saved offline on this device immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProduct} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="new-prod-name">Product Name</Label>
              <Input
                id="new-prod-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Peak Milk (Tin)"
                className="rounded-[16px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="new-prod-price">Price (GH₵)</Label>
                <Input
                  id="new-prod-price"
                  type="number"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="25.00"
                  className="rounded-[16px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="new-prod-qty">Opening Stock</Label>
                <Input
                  id="new-prod-qty"
                  type="number"
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="rounded-[16px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="new-prod-min">Min Threshold</Label>
                <Input
                  id="new-prod-min"
                  type="number"
                  value={newMinQty}
                  onChange={(e) => setNewMinQty(e.target.value)}
                  className="rounded-[16px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Category</Label>
                <Select
                  value={newCategory}
                  onValueChange={(v) => setNewCategory(v as ProductCategory)}
                >
                  <SelectTrigger className="w-full rounded-[16px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Grains & Oil">Grains &amp; Oil</SelectItem>
                    <SelectItem value="Beverages">Beverages</SelectItem>
                    <SelectItem value="Pantry">Pantry</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="rounded-full bg-[#00543b] text-white hover:bg-[#004530]"
              >
                Save Product
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </MobileShell>
  )
}
