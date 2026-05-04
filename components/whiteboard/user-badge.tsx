'use client'

import type { UserAwareness } from '@/lib/whiteboard-types'
import { cn } from '@/lib/utils'

interface UserBadgeProps {
  user: UserAwareness
  isLocal?: boolean
}

export function UserBadge({ user, isLocal = false }: UserBadgeProps) {
  return (
    <div 
      className={cn(
        'flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-white shadow-sm',
        isLocal && 'ring-2 ring-foreground ring-offset-2'
      )}
      style={{ backgroundColor: user.color }}
    >
      <div className="h-2 w-2 animate-pulse rounded-full bg-white/80" />
      <span>{user.name}</span>
      {isLocal && <span className="text-white/70">(You)</span>}
    </div>
  )
}

interface UserListProps {
  localUser: UserAwareness | null
  remoteUsers: Map<number, UserAwareness>
  isConnected: boolean
}

export function UserList({ localUser, remoteUsers, isConnected }: UserListProps) {
  const totalUsers = 1 + remoteUsers.size

  return (
    <div className="flex items-center gap-3">
      {/* Connection status */}
      <div className="flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-sm shadow-sm backdrop-blur-sm">
        <div 
          className={cn(
            'h-2 w-2 rounded-full',
            isConnected ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'
          )} 
        />
        <span className="text-muted-foreground">
          {isConnected ? `${totalUsers} online` : 'Connecting...'}
        </span>
      </div>

      {/* User avatars */}
      <div className="flex -space-x-2">
        {localUser && (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-sm ring-2 ring-foreground"
            style={{ backgroundColor: localUser.color }}
            title={`${localUser.name} (You)`}
          >
            {localUser.name.charAt(0)}
          </div>
        )}
        {Array.from(remoteUsers.values()).slice(0, 5).map((user) => (
          <div
            key={user.id}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: user.color }}
            title={user.name}
          >
            {user.name.charAt(0)}
          </div>
        ))}
        {remoteUsers.size > 5 && (
          <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-muted text-xs font-medium shadow-sm">
            +{remoteUsers.size - 5}
          </div>
        )}
      </div>
    </div>
  )
}
