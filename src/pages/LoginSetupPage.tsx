import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { icons } from '@/assets/icons'
import { MobileShell } from '@/components/layout/MobileShell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useTradeBook } from '@/context/TradeBookContext'

export function LoginSetupPage() {
  const navigate = useNavigate()
  const { profile, updateShopProfile } = useTradeBook()

  const [shopName, setShopName] = useState(profile.shopName)
  const [marketTown, setMarketTown] = useState(profile.marketTown)
  const [phone, setPhone] = useState(profile.phone)
  const [pin, setPin] = useState(profile.pin)
  const [showPin, setShowPin] = useState(true)

  const handleOpenBook = (e: FormEvent) => {
    e.preventDefault()
    if (!phone.trim() || pin.trim().length < 4) {
      toast.error('Please enter your phone number and 4-digit PIN')
      return
    }
    updateShopProfile({
      ...profile,
      shopName: shopName.trim() || profile.shopName,
      marketTown: marketTown.trim() || profile.marketTown,
      phone: phone.trim(),
      pin: pin.trim(),
    })
    toast.success(`Opened ${shopName.trim() || profile.shopName}`)
    navigate('/')
  }

  return (
    <MobileShell className="gap-6 px-4 pt-6 pb-8">
      <Card className="gap-3 rounded-[20px] border-0 bg-[#0b6e4f] p-6 shadow-none">
        <div className="flex w-full items-center justify-between">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-[20px] bg-[#00543b]">
            <img
              src={icons.storefrontLg}
              alt=""
              className="size-7"
              aria-hidden="true"
            />
          </div>
          <Badge className="rounded-full border-0 bg-[#fe932c] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#4d2600]">
            Works Offline
          </Badge>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[30px] leading-[36px] font-extrabold tracking-[-0.25px] text-white">
            SikaBook
          </h1>
          <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#98edc6]">
            Simple stock, sales &amp; customer credit book for your shop.
          </p>
        </div>
      </Card>

      <Tabs defaultValue="setup" className="gap-6">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-full border border-[#bec9c1] bg-[#ebefea] p-[5px]">
          <TabsTrigger
            value="setup"
            className="min-h-[44px] rounded-full border-0 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#3f4943] shadow-none data-[state=active]:bg-[#00543b] data-[state=active]:text-white data-[state=active]:shadow-none"
          >
            New Shop Setup
          </TabsTrigger>
          <TabsTrigger
            value="signin"
            className="min-h-[44px] rounded-full border-0 text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-[#3f4943] shadow-none data-[state=active]:bg-[#00543b] data-[state=active]:text-white data-[state=active]:shadow-none"
          >
            Sign In
          </TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="mt-0">
          <Card className="rounded-[20px] border-[#bec9c1] bg-white p-6 shadow-none">
            <form onSubmit={handleOpenBook} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="shop-name"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  Business / Shop Name
                </Label>
                <Input
                  id="shop-name"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Makola Mart"
                  className="min-h-[48px] rounded-[16px] border-[#bec9c1] bg-[#f1f5f0] px-[13px] py-3 text-[16px] leading-[24px] text-[#181d1a] shadow-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="market-town"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  Market or Town
                </Label>
                <Input
                  id="market-town"
                  value={marketTown}
                  onChange={(e) => setMarketTown(e.target.value)}
                  placeholder="Makola Market, Accra"
                  className="min-h-[48px] rounded-[16px] border-[#bec9c1] bg-[#f1f5f0] px-[13px] py-3 text-[16px] leading-[24px] text-[#181d1a] shadow-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="phone-setup"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  Phone Number
                </Label>
                <Input
                  id="phone-setup"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="024 810 3340"
                  className="min-h-[48px] rounded-[16px] border-[#bec9c1] bg-[#f1f5f0] px-[13px] py-3 font-mono text-[16px] leading-[24px] font-medium text-[#181d1a] shadow-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="pin-setup"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  4-Digit PIN
                </Label>
                <div className="flex min-h-[48px] w-full items-center rounded-[16px] border border-[#bec9c1] bg-[#f1f5f0] px-[13px]">
                  <Input
                    id="pin-setup"
                    type={showPin ? 'text' : 'password'}
                    maxLength={4}
                    inputMode="numeric"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="h-auto border-0 bg-transparent px-0 py-3 font-mono text-[16px] leading-[24px] font-medium text-[#181d1a] shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="flex shrink-0 items-center justify-center p-1"
                  >
                    <img
                      src={icons.eye}
                      alt=""
                      className="h-[12.5px] w-[20px]"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="h-[50px] w-full gap-2 rounded-full bg-[#00543b] text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#004530]"
              >
                <img
                  src={icons.lockOpen}
                  alt=""
                  className="size-5"
                  aria-hidden="true"
                />
                <span>Open My Shop Book</span>
              </Button>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="signin" className="mt-0">
          <Card className="rounded-[20px] border-[#bec9c1] bg-white p-6 shadow-none">
            <form onSubmit={handleOpenBook} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="phone-signin"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  Phone Number
                </Label>
                <Input
                  id="phone-signin"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="024 810 3340"
                  className="min-h-[48px] rounded-[16px] border-[#bec9c1] bg-[#f1f5f0] px-[13px] py-3 font-mono text-[16px] leading-[24px] font-medium text-[#181d1a] shadow-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="pin-signin"
                  className="text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#181d1a]"
                >
                  4-Digit PIN
                </Label>
                <div className="flex min-h-[48px] w-full items-center rounded-[16px] border border-[#bec9c1] bg-[#f1f5f0] px-[13px]">
                  <Input
                    id="pin-signin"
                    type={showPin ? 'text' : 'password'}
                    maxLength={4}
                    inputMode="numeric"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="h-auto border-0 bg-transparent px-0 py-3 font-mono text-[16px] leading-[24px] font-medium text-[#181d1a] shadow-none focus-visible:ring-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="flex shrink-0 items-center justify-center p-1"
                  >
                    <img
                      src={icons.eye}
                      alt=""
                      className="h-[12.5px] w-[20px]"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="h-[50px] w-full gap-2 rounded-full bg-[#00543b] text-[14px] leading-[20px] font-semibold tracking-[0.1px] text-white hover:bg-[#004530]"
              >
                <img
                  src={icons.lockOpen}
                  alt=""
                  className="size-5"
                  aria-hidden="true"
                />
                <span>Open My Shop Book</span>
              </Button>
            </form>
          </Card>
        </TabsContent>
      </Tabs>

      <footer className="flex items-center justify-center gap-2 px-3">
        <img
          src={icons.shieldCheck}
          alt=""
          className="h-[18px] w-[14.77px] shrink-0"
          aria-hidden="true"
        />
        <p className="text-center text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
          Your records stay safe on this phone even without internet.
        </p>
      </footer>
    </MobileShell>
  )
}
