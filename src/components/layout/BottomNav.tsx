import { Link, useLocation } from 'react-router'
import { icons } from '@/assets/icons'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Home',
    icon: icons.navHome,
    activeIcon: icons.navHomeActive,
  },
  {
    to: '/sales',
    label: 'Sales',
    icon: icons.navSales,
    activeIcon: icons.navSalesActive,
  },
  {
    to: '/stock',
    label: 'Stock',
    icon: icons.navStock,
    activeIcon: icons.navStockActive,
  },
  {
    to: '/credit',
    label: 'Credit',
    icon: icons.navCredit,
    activeIcon: icons.navCreditActive,
  },
] as const

export function BottomNav() {
  const { pathname } = useLocation()

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 z-20 w-full max-w-[448px] -translate-x-1/2 border-t border-[#bec9c1] bg-white px-3 pt-[9px] pb-2"
    >
      <ul className="flex w-full items-start justify-center gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.to
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 rounded-[16px] py-1 transition-colors',
                  isActive
                    ? 'bg-[#bdffde] text-[#00543b]'
                    : 'text-[#3f4943] hover:bg-[#f1f5f0]',
                )}
              >
                <img
                  src={isActive ? item.activeIcon : item.icon}
                  alt=""
                  className="size-6"
                  aria-hidden="true"
                />
                <span className="text-[12px] leading-[16px] font-semibold tracking-[0.2px]">
                  {item.label}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
