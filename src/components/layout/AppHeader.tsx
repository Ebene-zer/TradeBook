import { Link } from 'react-router'
import { icons } from '@/assets/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useTradeBook } from '@/context/TradeBookContext'
import { cn } from '@/lib/utils'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function AppHeader() {
  const { profile, pendingCount, isSyncing, syncNow } = useTradeBook()

  const handleSync = () => {
    if (isSyncing) return
    void syncNow() // shows its own success / offline / error message
  }

  return (
    <header className="sticky top-0 z-20 flex w-full items-center justify-between border-b border-[#bec9c1] bg-[#f7faf5] px-4 pt-3 pb-[13px]">
      <Link
        to="/login"
        className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#00543b]"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-[20px] bg-[#0b6e4f]">
          <img
            src={icons.storefront}
            alt=""
            className="size-[22px]"
            aria-hidden="true"
          />
        </div>
        <div className="flex flex-col items-start">
          <h1 className="font-display text-[16px] leading-[20px] font-bold text-[#181d1a]">
            {profile.shopName}
          </h1>
          <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
            {greeting()}
            {profile.ownerName ? `, ${profile.ownerName}` : ''}
          </p>
        </div>
      </Link>

      <div className="flex items-center gap-2">
        {pendingCount > 0 ? (
          <Badge className="gap-1 rounded-full border-0 bg-[#ffede3] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#904d00]">
            <img
              src={icons.cloudOff}
              alt=""
              className="size-4"
              aria-hidden="true"
            />
            <span>{pendingCount} Pending</span>
          </Badge>
        ) : (
          <Badge className="gap-1 rounded-full border-0 bg-[#bdffde] px-3 py-1 text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-[#00543b]">
            <img
              src={icons.cloudDone}
              alt=""
              className="size-4"
              aria-hidden="true"
            />
            <span>Synced</span>
          </Badge>
        )}

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleSync}
          aria-label="Sync pending records now"
          className="size-10 rounded-full border-[#bec9c1] bg-white hover:bg-[#ebefea]"
        >
          <img
            src={icons.sync}
            alt=""
            className={cn('size-5', isSyncing && 'animate-spin')}
            aria-hidden="true"
          />
        </Button>
      </div>
    </header>
  )
}
