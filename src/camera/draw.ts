import { BONES, P, jointAngle, type Lm } from './analyze'

/** Цвет угла в локте: зелёный — прямая рука, жёлтый — почти, красный — согнута */
export const angleColor = (deg: number) => (deg >= 155 ? '#22c55e' : deg >= 140 ? '#eab308' : '#ef4444')

/**
 * Скелет поверх кадра. img — точки в долях кадра, world — в метрах (для углов).
 * Холст уже нужного размера. angles — готовые углы локтей (иначе считаются по точкам).
 */
export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  img: Lm[],
  world: Lm[] | null,
  opts: { dim?: boolean; mirror?: boolean; angles?: { l: number; r: number } } = {}
) {
  const { width: w, height: h } = ctx.canvas
  const s = Math.max(2, Math.min(w, h) / 160)
  // Зеркалим точки, а не холст: иначе подписи углов читались бы задом наперёд
  const pt = (l: Lm) => [(opts.mirror ? 1 - l.x : l.x) * w, l.y * h] as const
  const seen = (l: Lm) => (l.visibility ?? 1) > 0.4

  ctx.lineCap = 'round'
  ctx.globalAlpha = opts.dim ? 0.45 : 1
  for (const [a, b] of BONES) {
    if (!img[a] || !img[b] || !seen(img[a]) || !seen(img[b])) continue
    const [x1, y1] = pt(img[a])
    const [x2, y2] = pt(img[b])
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    // Тонкая тёмная подложка и светлая линия с мягким свечением
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(2,6,23,0.55)'
    ctx.lineWidth = s * 2.2
    ctx.stroke()
    ctx.shadowColor = 'rgba(186,230,253,0.85)'
    ctx.shadowBlur = s * 4
    ctx.strokeStyle = 'rgba(241,245,249,0.95)'
    ctx.lineWidth = s * 1.1
    ctx.stroke()
    ctx.shadowBlur = 0
  }
  // Локти — с цветом по углу
  const elbows: [number, number, number][] = [
    [P.lShoulder, P.lElbow, P.lWrist],
    [P.rShoulder, P.rElbow, P.rWrist]
  ]
  elbows.forEach(([a, b, c], k) => {
    if (!img[b] || !seen(img[b])) return
    const deg = opts.angles ? (k ? opts.angles.r : opts.angles.l) : jointAngle((world ?? img)[a], (world ?? img)[b], (world ?? img)[c])
    const [x, y] = pt(img[b])
    ctx.fillStyle = angleColor(deg)
    ctx.shadowColor = angleColor(deg)
    ctx.shadowBlur = s * 6
    ctx.beginPath()
    ctx.arc(x, y, s * 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.font = `600 ${Math.round(s * 7)}px system-ui, sans-serif`
    ctx.lineWidth = s * 1.6
    ctx.strokeStyle = 'rgba(15,23,42,0.85)'
    const label = `${Math.round(deg)}°`
    ctx.strokeText(label, x + s * 5, y - s * 3)
    ctx.fillText(label, x + s * 5, y - s * 3)
  })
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
