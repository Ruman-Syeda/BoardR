export interface Point {
  x: number
  y: number
}

export interface Stroke {
  id: string
  points: Point[]
  color: string
  width: number
  userId: string
}

export interface UserAwareness {
  id: string
  name: string
  color: string
  cursor: Point | null
}

export interface DrawingState {
  strokes: Stroke[]
}

export const COLORS = [
  '#000000',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
] as const

export const STROKE_WIDTHS = [2, 4, 8, 12, 20] as const

export const USER_COLORS = [
  '#ef4444',
  '#f97316',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
] as const
