'use client'

import { useState, useCallback } from 'react'
import { useYjsProvider } from '@/hooks/use-yjs-provider'
import { Canvas } from './canvas'
import { Toolbar } from './toolbar'
import { RemoteCursors } from './remote-cursors'
import { UserList } from './user-badge'
import type { Stroke, Point } from '@/lib/whiteboard-types'
import { COLORS, STROKE_WIDTHS } from '@/lib/whiteboard-types'

interface WhiteboardProps {
  roomId: string
}

export function Whiteboard({ roomId }: WhiteboardProps) {
  const {
    strokes,
    remoteUsers,
    isConnected,
    localUser,
    addStroke,
    updateCursor,
    clearStrokes,
    undoLastStroke,
  } = useYjsProvider(roomId)

  const [currentColor, setCurrentColor] = useState<string>(COLORS[0])
  const [currentWidth, setCurrentWidth] = useState<number>(STROKE_WIDTHS[1])

  const handleStrokeComplete = useCallback((stroke: Stroke) => {
    addStroke(stroke)
  }, [addStroke])

  const handleCursorMove = useCallback((cursor: Point | null) => {
    updateCursor(cursor)
  }, [updateCursor])

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-neutral-100">
      {/* Header */}
      <header className="flex flex-col gap-3 border-b border-blue-200 bg-gradient-to-r from-white to-blue-50/50 px-4 py-3 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
          <h1 className="truncate text-xl font-bold text-blue-600 sm:text-2xl">
            BoardR
          </h1>
          <span className="w-fit rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground sm:text-sm">
            Room: {roomId}
          </span>
        </div>
        <UserList 
          localUser={localUser} 
          remoteUsers={remoteUsers} 
          isConnected={isConnected} 
        />
      </header>

      {/* Canvas Area */}
      <main className="relative flex-1">
        {/* Drawing canvas */}
        {localUser && (
          <Canvas
            strokes={strokes}
            currentColor={currentColor}
            currentWidth={currentWidth}
            userId={localUser.id}
            onStrokeComplete={handleStrokeComplete}
            onCursorMove={handleCursorMove}
          />
        )}

        {/* Remote cursors overlay */}
        <RemoteCursors users={remoteUsers} />

        {/* Toolbar - floating at bottom center */}
        <div className="absolute inset-x-0 bottom-4 flex justify-center px-2 sm:bottom-6">
          <Toolbar
            currentColor={currentColor}
            currentWidth={currentWidth}
            onColorChange={setCurrentColor}
            onWidthChange={setCurrentWidth}
            onUndo={undoLastStroke}
            onClear={clearStrokes}
          />
        </div>
      </main>
    </div>
  )
}
