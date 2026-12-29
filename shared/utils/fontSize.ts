// shared/utils/fontSize.ts

/** Tamaños de texto disponibles para las preferencias del usuario. */
export const FONT_SIZES = ['compact', 'base', 'large'] as const

export type FontSize = (typeof FONT_SIZES)[number]

export interface FontSizeOption {
  value: FontSize
  label: string
  description: string
  /** Porcentaje aplicado al font-size del documento. */
  scale: number
}

export const DEFAULT_FONT_SIZE: FontSize = 'base'

export const FONT_SIZE_OPTIONS: readonly FontSizeOption[] = [
  {
    value: 'compact',
    label: 'Compacto',
    description: '90% · muestra más información en pantalla',
    scale: 90
  },
  {
    value: 'base',
    label: 'Base',
    description: '100% · tamaño actual del sistema',
    scale: 100
  },
  {
    value: 'large',
    label: 'Grande',
    description: '125% · texto más grande y legible',
    scale: 125
  }
]

export const isFontSize = (value: unknown): value is FontSize =>
  typeof value === 'string' && (FONT_SIZES as readonly string[]).includes(value)

export const getFontSizeScale = (value: FontSize | null | undefined): number =>
  FONT_SIZE_OPTIONS.find((option) => option.value === value)?.scale ?? 100
