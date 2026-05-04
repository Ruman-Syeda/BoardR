'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import * as Y from 'yjs'
import { WebrtcProvider } from 'y-webrtc'
import type { Stroke, UserAwareness, Point } from '@/lib/whiteboard-types'
import { USER_COLORS } from '@/lib/whiteboard-types'

const PUBLIC_SIGNALING_SERVERS = [
  'wss://signaling.yjs.dev',
  'wss://y-webrtc-signaling-eu.herokuapp.com',
  'wss://y-webrtc-signaling-us.herokuapp.com',
]

function getSignalingServers(): string[] {
  if (typeof window === 'undefined') {
    return PUBLIC_SIGNALING_SERVERS
  }

  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  const sameOriginSignaling = `${protocol}://${window.location.host}/signaling`

  return [sameOriginSignaling, ...PUBLIC_SIGNALING_SERVERS]
}

function generateUserId(): string {
  return Math.random().toString(36).substring(2, 10)
}

function generateUserName(): string {
  const adjectives = ['Happy', 'Clever', 'Swift', 'Bright', 'Calm', 'Bold', 'Keen', 'Wise']
  const nouns = ['Panda', 'Fox', 'Owl', 'Tiger', 'Eagle', 'Wolf', 'Bear', 'Hawk']
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`
}

export function useYjsProvider(roomId: string) {
  const ydocRef = useRef<Y.Doc | null>(null)
  const providerRef = useRef<WebrtcProvider | null>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [remoteUsers, setRemoteUsers] = useState<Map<number, UserAwareness>>(new Map())
  const [isConnected, setIsConnected] = useState(false)
  const [localUser, setLocalUser] = useState<UserAwareness | null>(null)

  // Initialize Yjs
  useEffect(() => {
    const ydoc = new Y.Doc()
    ydocRef.current = ydoc

    const userId = generateUserId()
    const userName = generateUserName()
    const userColor = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)]

    const user: UserAwareness = {
      id: userId,
      name: userName,
      color: userColor,
      cursor: null,
    }
    setLocalUser(user)

    const provider = new WebrtcProvider(roomId, ydoc, {
      signaling: getSignalingServers(),
    })
    providerRef.current = provider

    // Set local awareness state
    provider.awareness.setLocalStateField('user', user)

    // Listen for connection status
    provider.on('synced', ({ synced }: { synced: boolean }) => {
      setIsConnected(synced)
    })

    // Listen for strokes changes
    const yStrokes = ydoc.getArray<Stroke>('strokes')
    
    const updateStrokes = () => {
      setStrokes(yStrokes.toArray())
    }

    yStrokes.observe(updateStrokes)
    updateStrokes()

    // Listen for awareness changes (remote cursors)
    const updateAwareness = () => {
      const states = provider.awareness.getStates()
      const users = new Map<number, UserAwareness>()
      
      states.forEach((state, clientId) => {
        if (clientId !== ydoc.clientID && state.user) {
          users.set(clientId, state.user as UserAwareness)
        }
      })
      
      setRemoteUsers(users)
    }

    provider.awareness.on('change', updateAwareness)
    updateAwareness()

    setIsConnected(true)

    return () => {
      yStrokes.unobserve(updateStrokes)
      provider.awareness.off('change', updateAwareness)
      provider.destroy()
      ydoc.destroy()
    }
  }, [roomId])

  // Add a stroke to the shared state
  const addStroke = useCallback((stroke: Stroke) => {
    if (!ydocRef.current) return
    const yStrokes = ydocRef.current.getArray<Stroke>('strokes')
    yStrokes.push([stroke])
  }, [])

  // Update local cursor position
  const updateCursor = useCallback((cursor: Point | null) => {
    if (!providerRef.current || !localUser) return
    providerRef.current.awareness.setLocalStateField('user', {
      ...localUser,
      cursor,
    })
  }, [localUser])

  // Clear all strokes
  const clearStrokes = useCallback(() => {
    if (!ydocRef.current) return
    const yStrokes = ydocRef.current.getArray<Stroke>('strokes')
    ydocRef.current.transact(() => {
      yStrokes.delete(0, yStrokes.length)
    })
  }, [])

  // Undo last stroke by current user
  const undoLastStroke = useCallback(() => {
    if (!ydocRef.current || !localUser) return
    const yStrokes = ydocRef.current.getArray<Stroke>('strokes')
    const allStrokes = yStrokes.toArray()
    
    // Find the last stroke by current user
    for (let i = allStrokes.length - 1; i >= 0; i--) {
      if (allStrokes[i].userId === localUser.id) {
        ydocRef.current.transact(() => {
          yStrokes.delete(i, 1)
        })
        break
      }
    }
  }, [localUser])

  return {
    strokes,
    remoteUsers,
    isConnected,
    localUser,
    addStroke,
    updateCursor,
    clearStrokes,
    undoLastStroke,
  }
}
