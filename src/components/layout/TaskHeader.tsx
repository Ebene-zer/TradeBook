import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { icons } from '@/assets/icons'
import { Button } from '@/components/ui/button'

interface TaskHeaderProps {
  title: string
  subtitle: string
  backTo?: string
  rightSlot?: ReactNode
}

export function TaskHeader({
  title,
  subtitle,
  backTo = '/',
  rightSlot,
}: TaskHeaderProps) {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-20 flex w-full items-center justify-between border-b border-[#bec9c1] bg-[#f7faf5] px-4 pt-3 pb-[13px]">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => navigate(backTo)}
          aria-label="Go back"
          className="size-10 shrink-0 rounded-full border-[#bec9c1] bg-white hover:bg-[#ebefea]"
        >
          <img
            src={icons.arrowBack}
            alt=""
            className="size-5"
            aria-hidden="true"
          />
        </Button>
        <div className="flex flex-col items-start">
          <h1 className="font-display text-[16px] leading-[22px] font-bold text-[#181d1a]">
            {title}
          </h1>
          <p className="text-[14px] leading-[20px] tracking-[0.1px] text-[#3f4943]">
            {subtitle}
          </p>
        </div>
      </div>

      {rightSlot}
    </header>
  )
}
