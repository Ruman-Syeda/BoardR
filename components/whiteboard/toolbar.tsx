'use client'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { COLORS, STROKE_WIDTHS } from '@/lib/whiteboard-types'
import { Undo2, Trash2 } from 'lucide-react'

interface ToolbarProps {
  currentColor: string
  currentWidth: number
  onColorChange: (color: string) => void
  onWidthChange: (width: number) => void
  onUndo: () => void
  onClear: () => void
}

export function Toolbar({
  currentColor,
  currentWidth,
  onColorChange,
  onWidthChange,
  onUndo,
  onClear,
}: ToolbarProps) {
  return (
    <div className="flex max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-3 rounded-xl bg-white/90 px-3 py-3 shadow-lg backdrop-blur-sm sm:gap-6 sm:px-4">
      {/* Colors */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">Color</span>
        <div className="flex flex-wrap gap-1">
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => onColorChange(color)}
              className={cn(
                'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 sm:h-7 sm:w-7',
                currentColor === color 
                  ? 'border-foreground scale-110' 
                  : 'border-transparent'
              )}
              style={{ backgroundColor: color }}
              aria-label={`Select ${color} color`}
            />
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="hidden h-8 w-px bg-border sm:block" />

      {/* Stroke Width */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">Size</span>
        <div className="flex flex-wrap items-center gap-1">
          {STROKE_WIDTHS.map((width) => (
            <button
              key={width}
              onClick={() => onWidthChange(width)}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-lg transition-colors sm:h-8 sm:w-8',
                currentWidth === width 
                  ? 'bg-foreground text-background' 
                  : 'hover:bg-muted'
              )}
              aria-label={`Select ${width}px stroke width`}
            >
              <div 
                className="rounded-full"
                style={{ 
                  width: Math.min(width + 4, 20), 
                  height: Math.min(width + 4, 20),
                  backgroundColor: currentWidth === width ? 'currentColor' : currentColor
                }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="hidden h-8 w-px bg-border sm:block" />

      {/* Actions */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={onUndo}
          aria-label="Undo last stroke"
          className="size-8 sm:size-9"
        >
          <Undo2 className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClear}
          aria-label="Clear canvas"
          className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive sm:size-9"
        >
          <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>
      </div>
    </div>
  )
}
