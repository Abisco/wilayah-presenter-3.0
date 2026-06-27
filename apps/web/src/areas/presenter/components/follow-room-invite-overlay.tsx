import type { PresenterFollowRoomInvite } from '../services'

export function FollowRoomInviteOverlay({
  invite,
}: {
  invite: PresenterFollowRoomInvite
}) {
  return (
    <aside
      aria-label="Follow room join details"
      className="absolute right-[4%] top-[5%] max-w-[620px] rounded-[28px] border border-white/20 bg-black/82 p-7 text-left text-white shadow-2xl backdrop-blur-sm"
    >
      <div className="min-w-0">
        <p className="text-2xl font-bold">Join the live room</p>
        <p className="mt-4 text-lg font-semibold text-white/78">Code</p>
        <p className="mt-1 truncate font-mono text-6xl font-bold">{invite.joinCode}</p>
        <p className="mt-4 text-lg font-semibold text-white/78">Go to</p>
        <p className="mt-1 break-all text-2xl font-semibold text-white/82">
          {formatFollowRoomInviteUrl(invite.joinUrl)}
        </p>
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
