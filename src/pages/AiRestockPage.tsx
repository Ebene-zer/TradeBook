import { useState, type FormEvent } from 'react'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  useTradeBook,
  type RestockSuggestion,
} from '@/context/TradeBookContext'

export function AiRestockPage() {
  const {
    activeSuggestions,
    acceptRestockSuggestion,
    editRestockSuggestionQty,
    dismissRestockSuggestion,
  } = useTradeBook()

  const [editing, setEditing] = useState<RestockSuggestion | null>(null)
  const [editQty, setEditQty] = useState('')

  const handleAccept = (suggestion: RestockSuggestion) => {
    acceptRestockSuggestion(suggestion.id)
    toast.success(
      `Added +${suggestion.suggestedQty} ${suggestion.unit} of ${suggestion.productName}`,
    )
  }

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const qty = Number.parseInt(editQty, 10)
    if (Number.isNaN(qty) || qty < 1) return
    editRestockSuggestionQty(editing.id, qty)
    toast.success(`Updated restock quantity to +${qty} ${editing.unit}`)
    setEditing(null)
  }

  return (
    <MobileShell>
      <TaskHeader
        backTo="/stock"
        title="AI Restock Ideas"
        subtitle="Optional · You approve every change"
        rightSlot={
          <Badge className="gap-1 rounded-full border-0 bg-[#bdffde] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b]">
            <img
              src={icons.sparkles}
              alt=""
              className="h-4 w-[15.2px]"
              aria-hidden="true"
            />
            <span>{activeSuggestions.length} Tips</span>
          </Badge>
        }
      />

      <main className="flex flex-col gap-6 p-4 pb-12">
        <Card className="flex-row items-start gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-[17px] shadow-none">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[16px] bg-[#fe932c]">
            <img
              src={icons.lightbulb}
              alt=""
              className="size-[22px]"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
              Based on your last 14 days
            </h2>
            <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
              Nothing is ordered automatically. Tap Accept to add stock or
              Dismiss to skip.
            </p>
          </div>
        </Card>

        <section className="flex flex-col gap-3">
          {activeSuggestions.length === 0 ? (
            <Card className="items-center rounded-[20px] border-[#bec9c1] bg-white p-6 text-center shadow-none">
              <p className="font-display text-[16px] font-bold text-[#181d1a]">
                All restock ideas reviewed
              </p>
              <p className="text-[14px] text-[#3f4943]">
                New suggestions will appear here as your daily sales update.
              </p>
            </Card>
          ) : (
            activeSuggestions.map((item) => (
              <Card
                key={item.id}
                className="gap-3 rounded-[20px] border-[#bec9c1] bg-white p-[17px] shadow-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                      {item.productName}
                    </h3>
                    <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#872700]">
                      {item.stockInfo}
                    </p>
                  </div>
                  <Badge className="shrink-0 rounded-full border-0 bg-[#bdffde] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b]">
                    +{item.suggestedQty} {item.unit}
                  </Badge>
                </div>

                <div className="rounded-[16px] bg-[#f1f5f0] p-3">
                  <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                    {item.reason}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => handleAccept(item)}
                    className="min-h-[44px] flex-1 rounded-full bg-[#00543b] px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-white hover:bg-[#004530]"
                  >
                    Accept (+{item.suggestedQty})
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditing(item)
                      setEditQty(String(item.suggestedQty))
                    }}
                    className="min-h-[44px] rounded-full bg-[#ebefea] px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a] hover:bg-[#dde3dc]"
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      dismissRestockSuggestion(item.id)
                      toast('Suggestion dismissed')
                    }}
                    className="min-h-[44px] rounded-full px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#3f4943] hover:bg-[#f1f5f0]"
                  >
                    Dismiss
                  </Button>
                </div>
              </Card>
            ))
          )}
        </section>
      </main>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Restock Quantity</DialogTitle>
            <DialogDescription>{editing?.productName}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="edit-restock-qty">
                Quantity ({editing?.unit})
              </Label>
              <Input
                id="edit-restock-qty"
                type="number"
                min={1}
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                className="min-h-[44px] rounded-[16px]"
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                className="rounded-full bg-[#00543b] text-white hover:bg-[#004530]"
              >
                Update Quantity
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MobileShell>
  )
}
