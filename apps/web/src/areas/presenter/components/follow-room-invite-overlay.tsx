import { cn } from '@wilayah/ui/lib/cn'

import type { PresenterFollowRoomInvite } from '../services'
import { createFollowRoomQrCodeSvgDataUrl } from '../services'

export function FollowRoomInviteOverlay({
  invite,
}: {
  invite: PresenterFollowRoomInvite
}) {
  const qrCodeDataUrl = createFollowRoomQrCodeSvgDataUrl({
    joinUrl: invite.joinUrl,
  })
  const fullSlide = invite.displayMode === 'full_slide'

  return (
    <aside
      aria-label="Follow room join details"
      className={cn(
        'absolute inset-0 z-20 grid place-items-center bg-black/88 text-white backdrop-blur-[2px]',
        fullSlide ? 'p-[6%]' : 'p-4',
      )}
    >
      <div
        className={cn(
          'grid w-full max-w-[1320px] items-center gap-8',
          fullSlide
            ? 'grid-cols-[minmax(0,1fr)_360px]'
            : 'grid-cols-[minmax(0,1fr)_180px] gap-6',
        )}
      >
        <div className="min-w-0">
          <p className={fullSlide ? 'text-5xl font-bold' : 'text-3xl font-bold'}>
            Join the live room
          </p>
          <p
            className={cn(
              'font-semibold text-white/78',
              fullSlide ? 'mt-5 text-3xl' : 'mt-3 text-xl',
            )}
          >
            Code
          </p>
          <p
            className={cn(
              'mt-1 truncate font-mono font-bold leading-none',
              fullSlide ? 'text-8xl' : 'text-6xl',
            )}
          >
            {invite.joinCode}
          </p>
          <p
            className={cn(
              'font-semibold text-white/78',
              fullSlide ? 'mt-5 text-3xl' : 'mt-3 text-xl',
            )}
          >
            Go to
          </p>
          <p
            className={cn(
              'mt-1 break-all font-semibold text-white/82',
              fullSlide ? 'text-4xl' : 'text-2xl',
            )}
          >
            {formatFollowRoomInviteUrl(invite.joinUrl)}
          </p>
        </div>
        <div
          className={cn(
            'grid place-items-center rounded-[28px] bg-white p-5 shadow-2xl',
            fullSlide ? 'size-[360px]' : 'size-[180px]',
          )}
        >
          <img
            alt="QR code for follow room link"
            className="size-full"
            src={qrCodeDataUrl}
          />
        </div>
      </div>
    </aside>
  )
}

function formatFollowRoomInviteUrl(joinUrl: string): string {
  try {
    const url = new URL(joinUrl)
    return `${url.host}${url.pathname}${url.search}`
  } catch {
    return joinUrl
  }
}
