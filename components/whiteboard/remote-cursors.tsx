'use client'

import type { UserAwareness } from '@/lib/whiteboard-types'

interface RemoteCursorsProps {
  users: Map<number, UserAwareness>
}

export function RemoteCursors({ users }: RemoteCursorsProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from(users.entries()).map(([clientId, user]) => {
        if (!user.cursor) return null

        return (
          <div
            key={clientId}
            className="absolute transition-all duration-75"
            style={{
              left: user.cursor.x,
              top: user.cursor.y,
              transform: 'translate(-2px, -2px)',
            }}
          >
            {/* Cursor pointer */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="drop-shadow-sm"
            >
              <path
                d="M5.65376 3.15503L20.5745 10.9562C21.6836 11.5389 21.4652 13.1647 20.2519 13.4464L13.3154 15.0646C12.9809 15.1443 12.7009 15.3701 12.5514 15.6815L9.60947 21.7063C9.06982 22.8303 7.43081 22.6263 7.18218 21.4029L4.06102 5.05913C3.84039 3.96984 4.93446 3.15503 5.65376 3.15503Z"
                fill={user.color}
                stroke="white"
                strokeWidth="1.5"
              />
            </svg>
            {/* User name label */}
            <div
              className="absolute left-4 top-4 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-white shadow-sm"
              style={{ backgroundColor: user.color }}
            >
              {user.name}
            </div>
          </div>
        )
      })}
    </div>
  )
}
