import { useState, type FormEvent } from 'react'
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
  formatCedis,
  useTradeBook,
  type CreditCustomer,
} from '@/context/TradeBookContext'
import { isValidPhone } from '@/lib/mappers'

export function CustomerCreditPage() {
  const {
    customers,
    totalCreditOwed,
    owingCustomersCount,
    recordCustomerPayment,
    addCustomer,
    sendSmsReminder,
    remindAllCustomers,
  } = useTradeBook()

  const [paymentTarget, setPaymentTarget] = useState<CreditCustomer | null>(
    null,
  )
  const [paymentAmount, setPaymentAmount] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [custName, setCustName] = useState('')
  const [custPhone, setCustPhone] = useState('')
  const [custBalance, setCustBalance] = useState('')

  const handleRemindAll = () => {
    const count = remindAllCustomers()
    toast.success(
      count > 0
        ? `SMS reminders sent to ${count} customers`
        : 'All owing customers have already been reminded',
    )
  }

  const handleRecordPayment = (e: FormEvent) => {
    e.preventDefault()
    if (!paymentTarget) return
    const amount = Number.parseFloat(paymentAmount)
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid payment amount')
      return
    }
    recordCustomerPayment(paymentTarget.id, amount)
    toast.success(
      `Recorded ${formatCedis(amount)} payment from ${paymentTarget.name}`,
    )
    setPaymentTarget(null)
  }

  const handleAddCustomer = (e: FormEvent) => {
    e.preventDefault()
    if (!custName.trim() || !custPhone.trim()) {
      toast.error('Enter customer name and phone number')
      return
    }
    if (!isValidPhone(custPhone)) {
      toast.error('Enter a valid phone number, e.g. 024 512 8890')
      return
    }
    const bal = Number.parseFloat(custBalance)
    addCustomer({
      name: custName.trim(),
      phone: custPhone.trim(),
      balance: Number.isNaN(bal) ? 0 : bal,
    })
    toast.success(`Added ${custName.trim()} to credit book`)
    setCustName('')
    setCustPhone('')
    setCustBalance('')
    setShowAddDialog(false)
  }

  return (
    <MobileShell>
      <AppHeader />

      <main className="flex flex-col gap-6 p-4 pb-24">
        {/* Customer Credit Summary */}
        <Card className="gap-3 rounded-[20px] border-[#bec9c1] bg-[#ffede3] p-6 shadow-none">
          <div className="flex items-center justify-between">
            <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#904d00]">
              Customer Credit Book
            </span>
            <Badge className="rounded-full border-0 bg-[#fe932c] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#4d2600]">
              {owingCustomersCount} owing
            </Badge>
          </div>

          <p className="font-display text-[30px] leading-[36px] font-extrabold tracking-[-0.25px] text-[#904d00]">
            {formatCedis(totalCreditOwed)}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleRemindAll}
              className="min-h-[44px] gap-1 rounded-full bg-[#904d00] px-4 py-3 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#784000]"
            >
              <img
                src={icons.smsWhite}
                alt=""
                className="size-[18px]"
                aria-hidden="true"
              />
              <span>Remind All (SMS)</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAddDialog(true)}
              className="min-h-[44px] rounded-full border-[#bec9c1] bg-white px-[17px] py-3 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#181d1a] shadow-none hover:bg-[#f1f5f0]"
            >
              + Customer
            </Button>
          </div>
        </Card>

        {/* Balances Due */}
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-[20px] leading-[26px] font-bold text-[#181d1a]">
            Balances Due
          </h2>

          <div className="flex flex-col gap-3">
            {customers.map((customer) => (
              <Card
                key={customer.id}
                className="gap-3 rounded-[20px] border-[#bec9c1] bg-white p-[17px] shadow-none"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
                      {customer.name}
                    </h3>
                    <p className="font-mono text-[12px] leading-[16px] font-medium text-[#3f4943]">
                      {customer.phone} · {customer.note}
                    </p>
                  </div>
                  <span className="font-display text-[20px] leading-[26px] font-bold text-[#904d00]">
                    {formatCedis(customer.balance)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    disabled={customer.balance <= 0}
                    onClick={() => {
                      setPaymentTarget(customer)
                      setPaymentAmount(String(customer.balance))
                    }}
                    className="min-h-[44px] flex-1 rounded-full bg-[#00543b] px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-white hover:bg-[#004530]"
                  >
                    Record Payment
                  </Button>

                  {customer.smsSent ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        toast.info(`SMS reminder already sent to ${customer.name}`)
                      }
                      className="min-h-[44px] gap-1 rounded-full bg-[#bdffde] px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b] hover:bg-[#a6f5cd] hover:text-[#00543b]"
                    >
                      <img
                        src={icons.checkGreen}
                        alt=""
                        className="size-4"
                        aria-hidden="true"
                      />
                      <span>SMS Sent</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        sendSmsReminder(customer.id)
                        toast.success(`SMS reminder sent to ${customer.name}`)
                      }}
                      className="min-h-[44px] gap-1 rounded-full bg-[#ffede3] px-3 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#904d00] hover:bg-[#ffe1cf] hover:text-[#904d00]"
                    >
                      <img
                        src={icons.smsAmber}
                        alt=""
                        className="size-4"
                        aria-hidden="true"
                      />
                      <span>SMS</span>
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>

      {/* Record Payment Dialog */}
      <Dialog
        open={Boolean(paymentTarget)}
        onOpenChange={(open) => !open && setPaymentTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              {paymentTarget?.name} · Balance:{' '}
              {paymentTarget ? formatCedis(paymentTarget.balance) : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="pay-amount">Amount Paid (GH₵)</Label>
              <Input
                id="pay-amount"
                type="number"
                step="0.01"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="min-h-[44px] rounded-[16px]"
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                className="rounded-full bg-[#00543b] text-white hover:bg-[#004530]"
              >
                Save Payment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Customer Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Credit Customer</DialogTitle>
            <DialogDescription>
              Track balances and send SMS payment reminders.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCustomer} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="cust-name">Customer Name</Label>
              <Input
                id="cust-name"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="e.g. Ama Serwaa"
                className="rounded-[16px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="cust-phone">Phone Number</Label>
              <Input
                id="cust-phone"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="024 000 0000"
                className="rounded-[16px] font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="cust-bal">Opening Balance (GH₵)</Label>
              <Input
                id="cust-bal"
                type="number"
                step="0.01"
                value={custBalance}
                onChange={(e) => setCustBalance(e.target.value)}
                placeholder="0.00"
                className="rounded-[16px]"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button
                type="submit"
                className="rounded-full bg-[#00543b] text-white hover:bg-[#004530]"
              >
                Save Customer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </MobileShell>
  )
}
