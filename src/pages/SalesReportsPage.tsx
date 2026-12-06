import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { AppHeader } from '@/components/layout/AppHeader'
import { BottomNav } from '@/components/layout/BottomNav'
import { MobileShell } from '@/components/layout/MobileShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  formatCedis,
  useTradeBook,
  type DateRange,
} from '@/context/TradeBookContext'
import { cn } from '@/lib/utils'

const RANGES: DateRange[] = ['Today', 'This Week', 'This Month']

export function SalesReportsPage() {
  const {
    transactions,
    todaySalesCount,
    todayCashReceived,
    todayCreditGiven,
  } = useTradeBook()

  const [range, setRange] = useState<DateRange>('Today')

  const multiplier = range === 'Today' ? 1 : range === 'This Week' ? 6 : 24
  const cashTotal = todayCashReceived * multiplier
  const creditTotal = todayCreditGiven * multiplier
  const combinedTotal = cashTotal + creditTotal
  const cashPct =
    combinedTotal > 0 ? Math.round((cashTotal / combinedTotal) * 100) : 0
  const creditPct = 100 - cashPct

  const salesHistory = transactions.filter((t) => t.kind !== 'repayment')
  const historyCount = todaySalesCount * multiplier

  return (
    <MobileShell>
      <AppHeader />

      <main className="flex flex-col gap-6 p-4 pb-24">
        {/* Date Range Pills */}
        <section className="flex items-center gap-2">
          {RANGES.map((item) => {
            const active = range === item
            return (
              <Button
                key={item}
                type="button"
                variant={active ? 'default' : 'outline'}
                onClick={() => setRange(item)}
                className={cn(
                  'h-auto rounded-full px-4 py-2 text-[12px] leading-[16px] font-semibold tracking-[0.2px] shadow-none',
                  active
                    ? 'border-0 bg-[#00543b] text-white hover:bg-[#004530]'
                    : 'border-[#bec9c1] bg-white px-[17px] py-[9px] text-[#181d1a] hover:bg-[#f1f5f0]',
                )}
              >
                {item}
              </Button>
            )
          })}
        </section>

        {/* Sales Breakdown */}
        <section className="grid grid-cols-2 gap-3">
          <Card className="gap-1 rounded-[20px] border-[#bec9c1] bg-[#bdffde] p-[17px] shadow-none">
            <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b]">
              Cash Collected
            </span>
            <p className="font-display text-[24px] leading-[30px] font-bold tracking-[-0.2px] text-[#00543b]">
              {formatCedis(cashTotal, 0)}
            </p>
            <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
              {cashPct}% of sales
            </span>
          </Card>

          <Card className="gap-1 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-[17px] shadow-none">
            <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#904d00]">
              Credit Given
            </span>
            <p className="font-display text-[24px] leading-[30px] font-bold tracking-[-0.2px] text-[#904d00]">
              {formatCedis(creditTotal, 0)}
            </p>
            <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
              {creditPct}% of sales
            </span>
          </Card>
        </section>

        {/* Sales History */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
              Sales History ({historyCount})
            </h2>
            <Link
              to="/record-sale"
              className="rounded-full bg-[#00543b] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-white hover:bg-[#004530]"
            >
              + New Sale
            </Link>
          </div>

          <Card className="gap-0 overflow-hidden rounded-[20px] border-[#bec9c1] bg-white p-0 shadow-none">
            {salesHistory.map((tx, idx) => {
              const badgeLabel =
                tx.kind === 'credit'
                  ? 'Credit'
                  : tx.kind === 'partial'
                    ? 'Partial'
                    : 'Paid'
              const isPaid = tx.kind === 'paid'
              const syncText = tx.synced ? 'Synced' : 'Pending sync'
              const itemSummary = tx.summary.replace(/ · (Credit|Cash|Partial)$/, '')
              const displaySummary =
                tx.id === 'tx-1' ? `2x Jasmine Rice · ${syncText}` : `${itemSummary} · ${syncText}`

              return (
                <Fragment key={tx.id}>
                  {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                          {tx.customerName}
                        </span>
                        <Badge
                          className={cn(
                            'rounded-full border-0 px-2 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px]',
                            isPaid
                              ? 'bg-[#bdffde] text-[#00543b]'
                              : 'bg-[#ffede3] text-[#904d00]',
                          )}
                        >
                          {badgeLabel}
                        </Badge>
                      </div>
                      <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                        {displaySummary}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-display text-[16px] leading-[22px] font-bold',
                        tx.kind === 'credit'
                          ? 'text-[#904d00]'
                          : 'text-[#181d1a]',
                      )}
                    >
                      {formatCedis(tx.amount)}
                    </span>
                  </div>
                </Fragment>
              )
            })}
          </Card>
        </section>
      </main>

      <BottomNav />
    </MobileShell>
  )
}
