import type { GripId } from '@/models/hema'

/**
 * Иллюстрации хватов крупным планом (SVG, viewBox 0 0 340 130).
 * Вид сбоку на плоскость клинка: навершие слева, остриё справа.
 */

const C = {
  outline: '#1c2128',
  steel: '#cdd3da',
  steelFar: '#8c96a1',
  finger: '#7a838e',
  blade: '#eef1f4',
  fuller: '#9aa3ad',
  hilt: '#5d6470',
  grip: '#4a2e17',
  wrap: '#2e1c0e',
  label: '#64748b',
  accent: '#f59e0b'
}
const O = `stroke="${C.outline}" stroke-width="2" stroke-linejoin="round"`

function sword(): string {
  const wraps = [44, 57, 70, 83, 96, 109].map((x) => `<line x1="${x}" y1="55" x2="${x + 6}" y2="69" stroke="${C.wrap}" stroke-width="1.5"/>`)
  return [
    `<polygon points="126,55 314,58 330,62 314,66 126,69" fill="${C.blade}" ${O}/>`,
    `<line x1="134" y1="62" x2="258" y2="62" stroke="${C.fuller}" stroke-width="2.2" stroke-linecap="round"/>`,
    `<rect x="32" y="54" width="88" height="16" rx="5" fill="${C.grip}" ${O}/>`,
    ...wraps,
    `<rect x="118" y="26" width="8" height="72" rx="4" fill="${C.hilt}" ${O}/>`,
    `<circle cx="122" cy="26" r="5.5" fill="${C.hilt}" ${O}/>`,
    `<circle cx="122" cy="98" r="5.5" fill="${C.hilt}" ${O}/>`,
    `<circle cx="22" cy="62" r="13" fill="${C.hilt}" ${O}/>`,
    `<circle cx="22" cy="62" r="5" fill="${C.steel}"/>`
  ].join('')
}

type Thumb = 'wrap' | 'flat'

/** Латная перчатка, обхватывающая меч в точке cx */
function hand(cx: number, thumb: Thumb = 'wrap', label = '', anchor: 'middle' | 'start' = 'middle', lx = cx): string {
  const fingers = [0, 1, 2]
    .map((i) => `<line x1="${cx - 9 + i * 9}" y1="64" x2="${cx - 9 + i * 9}" y2="80" stroke="${C.finger}" stroke-width="1.6" stroke-linecap="round"/>`)
    .join('')
  const thumbEl =
    thumb === 'flat'
      ? `<rect x="${cx + 4}" y="56.5" width="40" height="11" rx="5.5" fill="${C.steel}" ${O}/>`
      : `<rect x="${cx + 5}" y="44" width="17" height="10" rx="5" fill="${C.steel}" ${O}/>`
  return [
    `<polygon points="${cx - 15},46 ${cx + 13},46 ${cx + 9},8 ${cx - 19},8" fill="${C.steelFar}" ${O}/>`,
    `<rect x="${cx - 17}" y="42" width="34" height="42" rx="11" fill="${C.steel}" ${O}/>`,
    fingers,
    thumbEl,
    label ? `<text x="${lx}" y="120" text-anchor="${anchor}" font-size="11" font-family="system-ui, sans-serif" fill="${C.label}">${label}</text>` : ''
  ].join('')
}

/** Свободная рука — пунктирный контур */
function freeHand(cx: number, label: string): string {
  return [
    `<rect x="${cx - 17}" y="78" width="34" height="28" rx="10" fill="none" stroke="${C.label}" stroke-width="1.6" stroke-dasharray="4 3"/>`,
    `<text x="4" y="120" text-anchor="start" font-size="11" font-family="system-ui, sans-serif" fill="${C.label}">${label}</text>`
  ].join('')
}

function marker(x: number, y: number, label: string): string {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => {
      const r = (a * Math.PI) / 180
      return `<line x1="${x + Math.cos(r) * 7}" y1="${y + Math.sin(r) * 7}" x2="${x + Math.cos(r) * 13}" y2="${y + Math.sin(r) * 13}" stroke="${C.accent}" stroke-width="2.2" stroke-linecap="round"/>`
    })
    .join('')
  return `${rays}<text x="${x + 18}" y="${y + 4}" text-anchor="start" font-size="11" font-family="system-ui, sans-serif" fill="${C.label}">${label}</text>`
}

/** Внутренность SVG для хвата */
export function gripArt(id: GripId): string {
  switch (id) {
    case 'normal':
      return sword() + hand(50, 'wrap', 'левая') + hand(100, 'wrap', 'правая')
    case 'thumb':
      return (
        sword() +
        hand(50, 'wrap', 'левая') +
        hand(102, 'flat', 'правая') +
        `<text x="160" y="44" text-anchor="start" font-size="11" font-family="system-ui, sans-serif" fill="${C.label}">большой палец на плоскости</text>`
      )
    case 'pommel':
      return sword() + hand(22, 'wrap', 'левая — на навершии', 'start', 4) + hand(100, 'wrap', 'правая', 'start', 134)
    case 'onehand':
      return sword() + hand(100, 'wrap', 'правая', 'start', 134) + freeHand(50, 'левая свободна')
    case 'halfsword':
      return sword() + hand(100, 'wrap', 'правая') + hand(222, 'wrap', 'левая — на клинке')
    case 'mordschlag':
      return (
        `<g transform="translate(340,0) scale(-1,1)">${sword()}</g>` +
        hand(96, 'wrap', 'левая') +
        hand(160, 'wrap', 'правая') +
        marker(236, 18, 'удар гардой')
      )
  }
}
