import { BONES, P, jointAngle, type Lm } from './analyze'

/** Цвет угла в локте: зелёный — прямая рука, жёлтый — почти, красный — согнута */
export const angleColor = (deg: number) => (deg >= 155 ? '#22c55e' : deg >= 140 ? '#eab308' : '#ef4444')

/**
 * Скелет поверх кадра. img — точки в долях кадра, world — в метрах (для углов).
 * Холст уже нужного размера; зеркалим через CSS, а не здесь.
 */
export function drawSkeleton(ctx: CanvasRenderingContext2D, img: Lm[], world: Lm[] | null, opts: { dim?: boolean } = {}) {
  const { width: w, height: h } = ctx.canvas
  const s = Math.max(2, Math.min(w, h) / 160)
  const pt = (l: Lm) => [l.x * w, l.y * h] as const
  const seen = (l: Lm) => (l.visibility ?? 1) > 0.4

  ctx.lineCap = 'round'
  ctx.globalAlpha = opts.dim ? 0.45 : 1
  for (const [a, b] of BONES) {
    if (!img[a] || !img[b] || !seen(img[a]) || !seen(img[b])) continue
    const [x1, y1] = pt(img[a])
    const [x2, y2] = pt(img[b])
    ctx.strokeStyle = 'rgba(15,23,42,0.75)'
    ctx.lineWidth = s * 2.6
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = s * 1.4
    ctx.stroke()
  }
  // Локти — с цветом по углу
  const elbows: [number, number, number][] = [
    [P.lShoulder, P.lElbow, P.lWrist],
    [P.rShoulder, P.rElbow, P.rWrist]
  ]
  for (const [a, b, c] of elbows) {
    if (!img[b] || !seen(img[b])) continue
    const deg = jointAngle((world ?? img)[a], (world ?? img)[b], (world ?? img)[c])
    const [x, y] = pt(img[b])
    ctx.fillStyle = angleColor(deg)
    ctx.beginPath()
    ctx.arc(x, y, s * 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = `600 ${Math.round(s * 7)}px system-ui, sans-serif`
    ctx.lineWidth = s * 1.6
    ctx.strokeStyle = 'rgba(15,23,42,0.85)'
    const label = `${Math.round(deg)}°`
    ctx.strokeText(label, x + s * 5, y - s * 3)
    ctx.fillText(label, x + s * 5, y - s * 3)
  }
  // Кисти
  for (const i of [P.lWrist, P.rWrist]) {
    if (!img[i] || !seen(img[i])) continue
    const [x, y] = pt(img[i])
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(x, y, s * 2.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
