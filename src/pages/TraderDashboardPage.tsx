import { Fragment } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { icons } from '@/assets/icons'
import { AppHeader } from '@/components/layout/AppHeader'
import { BottomNav } from '@/components/layout/BottomNav'
import { MobileShell } from '@/components/layout/MobileShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { formatCedis, useTradeBook } from '@/context/TradeBookContext'
import { cn } from '@/lib/utils'

export function TraderDashboardPage() {
  const navigate = useNavigate()
  const {
    todaySalesCount,
    todayTotalSales,
    todayCashReceived,
    todayCreditGiven,
    totalCreditOwed,
    owingCustomersCount,
    highestBalanceCustomer,
    lowStockProducts,
    transactions,
    remindAllCustomers,
    pendingCount,
  } = useTradeBook()

  const recentTransactions = transactions.slice(0, 3)

  const handleSendAllReminders = () => {
    const count = remindAllCustomers()
    toast.success(
      count > 0
        ? `SMS reminders queued for ${count} customers`
        : 'All owing customers have already been reminded',
    )
  }

  return (
    <MobileShell>
      <AppHeader />

      <main className="flex flex-col gap-6 p-4 pb-24">
        {/* Today's Sales Summary Card */}
        <Card className="gap-4 rounded-[20px] border-0 bg-[#0b6e4f] p-6 shadow-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={icons.payments}
                alt=""
                className="size-5"
                aria-hidden="true"
              />
              <h2 className="font-display text-[16px] leading-[22px] font-bold text-[#98edc6]">
                Today&apos;s Sales
              </h2>
            </div>
            <Badge className="rounded-full border-0 bg-[#00543b] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-white">
              {todaySalesCount} sales
            </Badge>
          </div>

          <div className="flex flex-col gap-1">
            <p className="font-display text-[30px] leading-[36px] font-extrabold tracking-[-0.25px] text-white">
              {formatCedis(todayTotalSales)}
            </p>
            <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#98edc6]">
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
              {' · '}
              {pendingCount > 0 ? 'Saved on device' : 'Synced'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[#00543b] pt-[13px]">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#98edc6]">
                Cash Received
              </span>
              <span className="font-display text-[16px] leading-[22px] font-bold text-white">
                {formatCedis(todayCashReceived)}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#98edc6]">
                Given on Credit
              </span>
              <span className="font-display text-[16px] leading-[22px] font-bold text-white">
                {formatCedis(todayCreditGiven)}
              </span>
            </div>
          </div>
        </Card>

        {/* Quick Actions */}
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
            Quick Actions
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <Link to="/record-sale" className="block">
              <Card className="h-full gap-3 rounded-[20px] border-[#bec9c1] bg-[#bdffde] p-[17px] shadow-none transition-opacity hover:opacity-95">
                <div className="flex size-11 items-center justify-center rounded-[16px] bg-[#00543b]">
                  <img
                    src={icons.pointOfSale}
                    alt=""
                    className="size-6"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                    Record Sale
                  </span>
                  <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                    Cash or credit
                  </span>
                </div>
              </Card>
            </Link>

            <Link to="/credit" className="block">
              <Card className="h-full gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-[17px] shadow-none transition-opacity hover:opacity-95">
                <div className="flex size-11 items-center justify-center rounded-[16px] bg-[#904d00]">
                  <img
                    src={icons.wallet}
                    alt=""
                    className="size-6"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                    Collect Credit
                  </span>
                  <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                    Full or partial
                  </span>
                </div>
              </Card>
            </Link>

            <Link to="/stock" className="block">
              <Card className="h-full gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede8] p-[17px] shadow-none transition-opacity hover:opacity-95">
                <div className="flex size-11 items-center justify-center rounded-[16px] bg-[#872700]">
                  <img
                    src={icons.inventoryBox}
                    alt=""
                    className="size-6"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                    Add Stock
                  </span>
                  <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                    Stock-in goods
                  </span>
                </div>
              </Card>
            </Link>

            <Link to="/credit" className="block">
              <Card className="h-full gap-3 rounded-[20px] border-[#bec9c1] bg-white p-[17px] shadow-none transition-opacity hover:opacity-95">
                <div className="flex size-11 items-center justify-center rounded-[16px] bg-[#fe932c]">
                  <img
                    src={icons.smsDark}
                    alt=""
                    className="size-6"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                    SMS Remind
                  </span>
                  <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                    {owingCustomersCount} customers due
                  </span>
                </div>
              </Card>
            </Link>
          </div>
        </section>

        {/* Outstanding Customer Credit */}
        <Card className="gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-[17px] shadow-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src={icons.creditBook}
                alt=""
                className="size-[22px]"
                aria-hidden="true"
              />
              <h2 className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                Total Credit Owed
              </h2>
            </div>
            <Badge className="rounded-full border-0 bg-[#fe932c] px-2 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#4d2600]">
              {owingCustomersCount} customers
            </Badge>
          </div>

          <div className="flex flex-col gap-1">
            <p className="font-display text-[24px] leading-[30px] font-bold tracking-[-0.2px] text-[#904d00]">
              {formatCedis(totalCreditOwed)}
            </p>
            {highestBalanceCustomer && (
              <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                Highest balance: {highestBalanceCustomer.name} (
                {formatCedis(highestBalanceCustomer.balance)})
              </p>
            )}
          </div>

          <div>
            <Button
              type="button"
              onClick={handleSendAllReminders}
              className="min-h-[44px] gap-1 rounded-full bg-[#904d00] px-4 py-3 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#784000]"
            >
              <img
                src={icons.send}
                alt=""
                className="size-[18px]"
                aria-hidden="true"
              />
              <span>Send SMS Reminders</span>
            </Button>
          </div>
        </Card>

        {/* Low Stock Alerts */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
                Low Stock Alerts
              </h2>
              <Badge className="flex size-6 items-center justify-center rounded-full border-0 bg-[#872700] p-0 text-[12px] leading-[16px] font-semibold text-white">
                {lowStockProducts.length}
              </Badge>
            </div>
            <Link
              to="/stock"
              className="text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#872700]"
            >
              View Stock
            </Link>
          </div>

          <Card className="gap-0 overflow-hidden rounded-[20px] border-[#bec9c1] bg-white p-0 shadow-none">
            {lowStockProducts.map((item, idx) => (
              <Fragment key={item.id}>
                {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                <button
                  type="button"
                  onClick={() => navigate('/ai-restock')}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#f7faf5]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#ffede8]">
                      <img
                        src={icons.warningTriangle}
                        alt=""
                        className="size-5"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                        {item.name}
                      </span>
                      <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#872700]">
                        {item.qty} left · Min {item.minQty}
                      </span>
                    </div>
                  </div>
                  <Badge className="rounded-full border-0 bg-[#ffede8] px-2 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#872700]">
                    Low
                  </Badge>
                </button>
              </Fragment>
            ))}
          </Card>
        </section>

        {/* Recent Transactions */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
              Recent Transactions
            </h2>
            <Link
              to="/sales"
              className="text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#00543b]"
            >
              See All
            </Link>
          </div>

          <Card className="gap-0 overflow-hidden rounded-[20px] border-[#bec9c1] bg-white p-0 shadow-none">
            {recentTransactions.map((tx, idx) => (
              <Fragment key={tx.id}>
                {idx > 0 && <Separator className="bg-[#bec9c1]" />}
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                        {tx.customerName}
                      </span>
                      <img
                        src={tx.synced ? icons.cloudDone : icons.cloudOff}
                        alt={tx.synced ? 'Synced' : 'Pending offline sync'}
                        className="size-4"
                      />
                    </div>
                    <span className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
                      {tx.summary}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        'font-display text-[16px] leading-[22px] font-bold',
                        tx.kind === 'credit'
                          ? 'text-[#904d00]'
                          : tx.isPositiveInflow
                            ? 'text-[#00543b]'
                            : 'text-[#181d1a]',
                      )}
                    >
                      {tx.isPositiveInflow ? '+' : ''}
                      {formatCedis(tx.amount)}
                    </span>
                    <span className="font-mono text-[12px] leading-[16px] font-medium text-[#3f4943]">
                      {tx.time}
                    </span>
                  </div>
                </div>
              </Fragment>
            ))}
          </Card>
        </section>
      </main>

      <BottomNav />
    </MobileShell>
  )
}
