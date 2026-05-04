'use client'

import { useState } from 'react'
import { Whiteboard } from '@/components/whiteboard/whiteboard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Users, Pencil, Zap } from 'lucide-react'

function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase()
}

export default function Home() {
  const [roomId, setRoomId] = useState<string | null>(null)
  const [inputRoomId, setInputRoomId] = useState('')

  const handleCreateRoom = () => {
    setRoomId(generateRoomId())
  }

  const handleJoinRoom = () => {
    if (inputRoomId.trim()) {
      setRoomId(inputRoomId.trim().toUpperCase())
    }
  }

  // If we have a room, show the whiteboard
  if (roomId) {
    return <Whiteboard roomId={roomId} />
  }

  // Landing page
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-linear-to-br from-neutral-50 to-neutral-100 px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-6xl font-black tracking-tighter text-blue-600 sm:text-7xl">
            BoardR
          </h1>
          <p className="mt-4 text-lg font-medium text-foreground">
            A collaborative whiteboard built for real-time drawing
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">Multi-user</p>
          </div>
          <div className="space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-600">
              <Zap className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">Real-time</p>
          </div>
          <div className="space-y-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
              <Pencil className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">Smooth drawing</p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-lg border-2 border-blue-500/20">
          <Button 
            onClick={handleCreateRoom} 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            size="lg"
          >
            Create New Room
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground">
                Or join existing
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              type="text"
              placeholder="Enter room code"
              value={inputRoomId}
              onChange={(e) => setInputRoomId(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
              className="font-mono uppercase border-blue-300 focus:border-blue-500 focus:ring-blue-500"
              maxLength={8}
            />
            <Button 
              onClick={handleJoinRoom} 
              variant="secondary"
              disabled={!inputRoomId.trim()}
              className="bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50"
            >
              Join
            </Button>
          </div>
        </div>

        {/* Footer note */}
        <div className="space-y-1 text-center text-xs text-muted-foreground">
          <p>Peer-to-peer sync via WebRTC. No data stored on servers.</p>
          <p>Made by Ruman</p>
        </div>
      </div>
    </div>
  )
}
