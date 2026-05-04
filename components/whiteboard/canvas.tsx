'use client'

import { useRef, useEffect, useCallback, useState } from 'react'
import type { Stroke, Point } from '@/lib/whiteboard-types'

interface CanvasProps {
  strokes: Stroke[]
  currentColor: string
  currentWidth: number
  userId: string
  onStrokeComplete: (stroke: Stroke) => void
  onCursorMove: (cursor: Point | null) => void
}

export function Canvas({
  strokes,
  currentColor,
  currentWidth,
  userId,
  onStrokeComplete,
  onCursorMove,
}: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentStroke, setCurrentStroke] = useState<Point[]>([])
  const lastPointRef = useRef<Point | null>(null)

  // Resize canvas to fill container
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.scale(dpr, dpr)
      }
    }

    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [])

  // Draw all strokes
  const drawAllStrokes = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)

    // Draw completed strokes
    for (const stroke of strokes) {
      drawStroke(ctx, stroke.points, stroke.color, stroke.width)
    }

    // Draw current stroke being drawn
    if (currentStroke.length > 0) {
      drawStroke(ctx, currentStroke, currentColor, currentWidth)
    }
  }, [strokes, currentStroke, currentColor, currentWidth])

  // Draw a single stroke
  const drawStroke = (
    ctx: CanvasRenderingContext2D,
    points: Point[],
    color: string,
    width: number
  ) => {
    if (points.length < 2) return

    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.moveTo(points[0].x, points[0].y)

    // Use quadratic curves for smoother lines
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2
      const midY = (points[i].y + points[i + 1].y) / 2
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY)
    }

    // Draw to the last point
    const lastPoint = points[points.length - 1]
    ctx.lineTo(lastPoint.x, lastPoint.y)
    ctx.stroke()
  }

  // Redraw when strokes change
  useEffect(() => {
    drawAllStrokes()
  }, [drawAllStrokes])

  // Get point from event
  const getPoint = (e: React.PointerEvent): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  // Pointer event handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return // Only handle left click
    
    e.preventDefault()
    const point = getPoint(e)
    setIsDrawing(true)
    setCurrentStroke([point])
    lastPointRef.current = point
    
    // Capture pointer for smoother drawing
    canvasRef.current?.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    const point = getPoint(e)
    onCursorMove(point)

    if (!isDrawing) return

    // Throttle: only add point if it's far enough from last point
    const lastPoint = lastPointRef.current
    if (lastPoint) {
      const dist = Math.sqrt(
        Math.pow(point.x - lastPoint.x, 2) + Math.pow(point.y - lastPoint.y, 2)
      )
      if (dist < 2) return // Minimum distance threshold
    }

    setCurrentStroke(prev => [...prev, point])
    lastPointRef.current = point
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDrawing) return
    
    setIsDrawing(false)
    canvasRef.current?.releasePointerCapture(e.pointerId)

    if (currentStroke.length >= 2) {
      const stroke: Stroke = {
        id: `${userId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        points: currentStroke,
        color: currentColor,
        width: currentWidth,
        userId,
      }
      onStrokeComplete(stroke)
    }
    
    setCurrentStroke([])
    lastPointRef.current = null
  }

  const handlePointerLeave = () => {
    onCursorMove(null)
    if (isDrawing) {
      handlePointerUp({ pointerId: 0 } as React.PointerEvent)
    }
  }

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 cursor-crosshair"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      />
    </div>
  )
}
