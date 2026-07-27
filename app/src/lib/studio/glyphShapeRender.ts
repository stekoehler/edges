/** SVG geometry for rink glyph container shapes (headless — testable). */

import type { GlyphContainerShape } from './glyphShapeCatalog'
import {
  diamondPoints,
  invertedTrianglePoints,
  regularPolygonPoints,
  starPoints,
  trianglePoints,
} from './glyphShapeGeometry'

export interface GlyphShapeStroke {
  stroke: string
  width: number
}

export interface GlyphShapeLayout {
  radius: number
  squareHalf: number
}

export type GlyphShapePrimitive =
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; rx: number }
  | { kind: 'polygon'; points: string }
  | { kind: 'path'; d: string; fillRule?: 'evenodd' | 'nonzero' }

export interface GlyphShapeLayer {
  primitive: GlyphShapePrimitive
  /** When false, only stroke is drawn (outline ring). */
  filled?: boolean
}

export interface GlyphShapeRenderPlan {
  layers: GlyphShapeLayer[]
}

export interface GlyphUnitPathSpec {
  d: string
  /** Path coordinate space — icon is centered and scaled to fit layout diameter. */
  viewBox: { minX: number; minY: number; width: number; height: number }
}

/** Material Symbols paths (960×960, origin y = -960). */
const MATERIAL_ICON_VIEWBOX = { minX: 0, minY: -960, width: 960, height: 960 } as const

/** Unit-space paths scaled to rink layout at render time (cx, cy). */
const UNIT_PATH_SPECS: Partial<Record<GlyphContainerShape, GlyphUnitPathSpec>> = {
  'ice-skate': {
    d: 'M -2.2 5.2 L 1.2 -5.8 L 5.4 -5.2 L 6.8 0.2 L 3.4 6.2 L -3.6 6.4 Z M -4.8 6.4 L -3.2 8.6 L 0.8 8.4 L 2.4 6.2',
    viewBox: { minX: -8, minY: -9, width: 16, height: 18 },
  },
  'cham-spiral': {
    d: 'M480-400q-33 0-56.5-23.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 33-23.5 56.5T480-400Zm0 280q-139 0-241-91.5T122-440h82q14 104 92.5 172T480-200q117 0 198.5-81.5T760-480q0-117-81.5-198.5T480-760q-69 0-129 32t-101 88h110v80H120v-240h80v94q51-64 124.5-99T480-840q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-480q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-120Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'circle-x': {
    d: 'M296-270h75l107-164 108 164h78L519-488l133-202h-75l-98 152-98-152h-77l135 203-143 217Zm28 158.5Q251-143 197-197t-85.5-127Q80-397 80-480t31.5-156Q143-709 197-763t127-85.5Q397-880 480-880t156 31.5Q709-817 763-763t85.5 127Q880-563 880-480t-31.5 156Q817-251 763-197t-127 85.5Q563-80 480-80t-156-31.5ZM480-160q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Zm0-320Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'square-frame': {
    d: 'M300-300h360v-360H300v360Zm80-80v-200h200v200H380Zm-56 268.5Q251-143 197-197t-85.5-127Q80-397 80-480t31.5-156Q143-709 197-763t127-85.5Q397-880 480-880t156 31.5Q709-817 763-763t85.5 127Q880-563 880-480t-31.5 156Q817-251 763-197t-127 85.5Q563-80 480-80t-156-31.5ZM480-160q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Zm0-320Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  lightning: {
    // Main bolt subpath only — inner detail paths read as outline when filled.
    d: 'm280-80 160-300-320-40 480-460h80L520-580l320 40L360-80h-80Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  teardrop: {
    // Outer silhouette only — inner ring subpath reads as hollow heart.
    d: 'M480-100q-133 0-226.5-92T160-416q0-63 24.5-120.5T254-638l226-222 226 222q45 44 69.5 101.5T800-416q0 132-93.5 224T480-100Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  heart: {
    // Outer heart only — inner cutout subpath would read hollow at rink scale.
    d: 'm480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  cross: {
    d: 'm256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  star: {
    // Outer star silhouette — inner badge subpath would read hollow at rink scale.
    d: 'M233-120l65-281L80-590l288-25 112-265 112 265 288 25-218 189 65 281-247-149-247 149Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  spin: {
    d: 'M160-160v-80h110l-16-14q-52-46-73-105t-21-119q0-111 66.5-197.5T400-790v84q-72 26-116 88.5T240-478q0 45 17 87.5t53 78.5l10 10v-98h80v240H160Zm400-10v-84q72-26 116-88.5T720-482q0-45-17-87.5T650-648l-10-10v98h-80v-240h240v80H690l16 14q49 49 71.5 106.5T800-482q0 111-66.5 197.5T560-170Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'arrow-up': {
    d: 'M440-160v-487L216-423l-56-57 320-320 320 320-56 57-224-224v487h-80Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'arrow-right': {
    d: 'M647-440H160v-80h487L423-744l57-56 320 320-320 320-57-56 224-224Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'arrow-down': {
    d: 'M440-800v487L216-537l-56 57 320 320 320-320-56-57-224 224v-487h-80Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
  'arrow-left': {
    d: 'm313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z',
    viewBox: MATERIAL_ICON_VIEWBOX,
  },
}

function semicirclePath(cx: number, cy: number, r: number, side: 'left' | 'right' | 'upper' | 'lower'): string {
  switch (side) {
    case 'left':
      return `M ${cx},${cy - r} A ${r},${r} 0 0,0 ${cx},${cy + r} Z`
    case 'right':
      return `M ${cx},${cy - r} A ${r},${r} 0 0,1 ${cx},${cy + r} Z`
    case 'upper':
      return `M ${cx - r},${cy} A ${r},${r} 0 0,1 ${cx + r},${cy} Z`
    case 'lower':
      return `M ${cx - r},${cy} A ${r},${r} 0 0,0 ${cx + r},${cy} Z`
  }
}

function squareHalfPath(
  cx: number,
  cy: number,
  half: number,
  variant: 'left' | 'right' | 'upper-left-diag' | 'lower-right-diag',
): string {
  const x0 = cx - half
  const x1 = cx + half
  const y0 = cy - half
  const y1 = cy + half
  switch (variant) {
    case 'left':
      return `M ${x0},${y0} L ${cx},${y0} L ${cx},${y1} L ${x0},${y1} Z`
    case 'right':
      return `M ${cx},${y0} L ${x1},${y0} L ${x1},${y1} L ${cx},${y1} Z`
    case 'upper-left-diag':
      return `M ${x0},${y0} L ${x1},${y0} L ${x0},${y1} Z`
    case 'lower-right-diag':
      return `M ${x1},${y1} L ${x0},${y1} L ${x1},${y0} Z`
  }
}

function starLayer(cx: number, cy: number, r: number, points: number, innerRatio: number): GlyphShapeLayer {
  return {
    primitive: {
      kind: 'polygon',
      points: starPoints(cx, cy, r, r * innerRatio, points),
    },
  }
}

/** Build render layers for a container shape at rink-marker coordinates. */
export function glyphShapeRenderPlan(
  shape: GlyphContainerShape,
  cx: number,
  cy: number,
  layout: GlyphShapeLayout,
): GlyphShapeRenderPlan | null {
  if (shape === 'none') return null

  const { radius: r, squareHalf: half } = layout

  switch (shape) {
    case 'circle':
      return { layers: [{ primitive: { kind: 'circle', cx, cy, r } }] }
    case 'square':
      return {
        layers: [
          {
            primitive: {
              kind: 'rect',
              x: cx - half,
              y: cy - half,
              width: half * 2,
              height: half * 2,
              rx: 1,
            },
          },
        ],
      }
    case 'triangle':
      return { layers: [{ primitive: { kind: 'polygon', points: trianglePoints(cx, cy, r) } }] }
    case 'triangle-down':
      return { layers: [{ primitive: { kind: 'polygon', points: invertedTrianglePoints(cx, cy, r) } }] }
    case 'diamond':
      return { layers: [{ primitive: { kind: 'polygon', points: diamondPoints(cx, cy, r) } }] }
    case 'pentagon':
      return { layers: [{ primitive: { kind: 'polygon', points: regularPolygonPoints(cx, cy, r, 5) } }] }
    case 'hexagon':
      return { layers: [{ primitive: { kind: 'polygon', points: regularPolygonPoints(cx, cy, r, 6) } }] }
    case 'star-4':
      return { layers: [starLayer(cx, cy, r, 4, 0.28)] }
    case 'star-6':
      return { layers: [starLayer(cx, cy, r, 6, 0.38)] }
    case 'star-8':
      return { layers: [starLayer(cx, cy, r, 8, 0.42)] }
    case 'star-12':
      return { layers: [starLayer(cx, cy, r, 12, 0.48)] }
    case 'star-16':
      return { layers: [starLayer(cx, cy, r, 16, 0.52)] }
    case 'bullseye':
      return {
        layers: [
          { primitive: { kind: 'circle', cx, cy, r }, filled: false },
          { primitive: { kind: 'circle', cx, cy, r: r * 0.38 } },
        ],
      }
    case 'circle-left-half':
      return {
        layers: [
          { primitive: { kind: 'circle', cx, cy, r }, filled: false },
          { primitive: { kind: 'path', d: semicirclePath(cx, cy, r, 'left') } },
        ],
      }
    case 'circle-right-half':
      return {
        layers: [
          { primitive: { kind: 'circle', cx, cy, r }, filled: false },
          { primitive: { kind: 'path', d: semicirclePath(cx, cy, r, 'right') } },
        ],
      }
    case 'circle-upper-half':
      return {
        layers: [
          { primitive: { kind: 'circle', cx, cy, r }, filled: false },
          { primitive: { kind: 'path', d: semicirclePath(cx, cy, r, 'upper') } },
        ],
      }
    case 'circle-lower-half':
      return {
        layers: [
          { primitive: { kind: 'circle', cx, cy, r }, filled: false },
          { primitive: { kind: 'path', d: semicirclePath(cx, cy, r, 'lower') } },
        ],
      }
    case 'square-left-half':
      return {
        layers: [
          {
            primitive: {
              kind: 'rect',
              x: cx - half,
              y: cy - half,
              width: half * 2,
              height: half * 2,
              rx: 1,
            },
            filled: false,
          },
          { primitive: { kind: 'path', d: squareHalfPath(cx, cy, half, 'left') } },
        ],
      }
    case 'square-right-half':
      return {
        layers: [
          {
            primitive: {
              kind: 'rect',
              x: cx - half,
              y: cy - half,
              width: half * 2,
              height: half * 2,
              rx: 1,
            },
            filled: false,
          },
          { primitive: { kind: 'path', d: squareHalfPath(cx, cy, half, 'right') } },
        ],
      }
    case 'square-upper-left-diag':
      return {
        layers: [
          {
            primitive: {
              kind: 'rect',
              x: cx - half,
              y: cy - half,
              width: half * 2,
              height: half * 2,
              rx: 1,
            },
            filled: false,
          },
          { primitive: { kind: 'path', d: squareHalfPath(cx, cy, half, 'upper-left-diag') } },
        ],
      }
    case 'square-lower-right-diag':
      return {
        layers: [
          {
            primitive: {
              kind: 'rect',
              x: cx - half,
              y: cy - half,
              width: half * 2,
              height: half * 2,
              rx: 1,
            },
            filled: false,
          },
          { primitive: { kind: 'path', d: squareHalfPath(cx, cy, half, 'lower-right-diag') } },
        ],
      }
    case 'ice-skate':
    case 'cham-spiral':
    case 'circle-x':
    case 'square-frame':
    case 'lightning':
    case 'teardrop':
    case 'heart':
    case 'cross':
    case 'star':
    case 'spin':
    case 'arrow-up':
    case 'arrow-right':
    case 'arrow-down':
    case 'arrow-left':
      return null
    default:
      return null
  }
}

export function glyphShapeUnitPath(shape: GlyphContainerShape): GlyphUnitPathSpec | undefined {
  return UNIT_PATH_SPECS[shape]
}

/** SVG transform placing a viewBox-scaled unit path at rink coordinates. */
export function glyphShapeUnitPathTransform(
  shape: GlyphContainerShape,
  cx: number,
  cy: number,
  layout: GlyphShapeLayout,
): { d: string; transform: string } | null {
  const spec = UNIT_PATH_SPECS[shape]
  if (!spec) return null

  const { minX, minY, width, height } = spec.viewBox
  const centerX = minX + width / 2
  const centerY = minY + height / 2
  const target = layout.radius * 2 * 0.92
  const scale = target / Math.max(width, height)

  return {
    d: spec.d,
    transform: `translate(${cx},${cy}) scale(${scale}) translate(${-centerX},${-centerY})`,
  }
}

export function glyphShapeUnitScale(radius: number): number {
  return radius / 7
}
