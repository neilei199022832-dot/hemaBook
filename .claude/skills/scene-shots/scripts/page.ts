/** Страница для съёмки: рисует листы кадров тем же движком, что и приложение, и отправляет PNG скрипту */
import * as THREE from 'three'
import { SCALE, renderScene, sceneBounds, setCamera } from '@/fencing/render'
import { distanceOf, layoutScene } from '@/fencing/layout'
import { createStage } from '@/fencing/three/stage'
import type { Drawable, Paint, Scene } from '@/fencing/types'
import { getScene, shots, type Job, type Shot } from './scene'

const PAINT: Record<Paint, string> = {
  meCloth: '#b91c1c', meClothFar: '#7f1d1d', oppCloth: '#3b5b8a', oppClothFar: '#263b5c',
  steel: '#cdd3da', steelFar: '#8c96a1', steelDark: '#3f4650', blade: '#eef1f4', fuller: '#9aa3ad',
  hilt: '#5d6470', grip: '#4a2e17', outline: '#1c2128', shadow: 'rgba(0,0,0,.1)', ground: '#cbd5e1',
  trail: '#ef4444', trailOpp: '#94a3b8', hit: '#f59e0b', bind: '#3b82f6', chain: '#34d399',
  strain: '#dc2626', trailHilt: '#7c3aed'
}

let W = 420
let H = 340
const LABEL = 40
/** В видах спереди и сзади противник закрывает бойца, поэтому его убираем */
const alone = (view: string) => view === 'front' || view === 'back' || view.includes(':')
const withoutOpp = (s: Scene): Scene => ({ ...layoutScene(s), frames: layoutScene(s).frames.map((f) => ({ ...f, opp: undefined, bind: false })) })

function draw(c: CanvasRenderingContext2D, d: Drawable) {
  c.globalAlpha = d.opacity ?? 1
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  if (d.kind === 'line' || d.kind === 'polyline' || d.kind === 'poly') {
    d.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])))
    if (d.kind === 'poly') {
      c.closePath()
      c.fillStyle = PAINT[d.paint]
      c.fill()
      c.lineWidth = d.stroke ?? 6
      c.strokeStyle = d.stroke ? PAINT.outline : PAINT[d.paint]
      c.stroke()
      return
    }
    if (d.kind === 'line' && d.outline) {
      c.lineWidth = d.width + 2 * d.outline
      c.strokeStyle = PAINT.outline
      c.stroke()
    }
    c.lineWidth = d.width
    c.strokeStyle = PAINT[d.paint]
    c.stroke()
    return
  }
  if (d.kind === 'ellipse') c.ellipse(d.c[0], d.c[1], d.rx, d.ry, 0, 0, Math.PI * 2)
  else c.arc(d.c[0], d.c[1], d.r, 0, Math.PI * 2)
  if (d.kind === 'circle' && d.ring) {
    c.lineWidth = 4
    c.strokeStyle = PAINT[d.paint]
    c.stroke()
    return
  }
  c.fillStyle = PAINT[d.paint]
  c.fill()
  if (d.kind === 'circle' && d.stroke) {
    c.lineWidth = d.stroke
    c.strokeStyle = PAINT.outline
    c.stroke()
  }
}

const CAM_2D: Record<string, [number, number]> = { side: [20, 9], front: [90, 5], back: [-90, 5], top: [0, 90] }

function cell2d(c: CanvasRenderingContext2D, scene: Scene, view: string, time: number) {
  const b =
    view === 'side'
      ? sceneBounds(scene)
      : view === 'top'
        ? { ...sceneBounds(scene), y: -1.1 * SCALE, height: 2.2 * SCALE }
        : { x: -1.2 * SCALE, y: -2.4 * SCALE, width: 2.4 * SCALE, height: 2.6 * SCALE }
  const k = Math.min(W / b.width, H / b.height)
  c.save()
  c.translate((W - b.width * k) / 2 - b.x * k, (H - b.height * k) / 2 - b.y * k)
  c.scale(k, k)
  setCamera(...CAM_2D[view])
  try {
    renderScene(scene, time, true).drawables.forEach((d) => draw(c, d))
  } finally {
    setCamera(20, 9)
    c.restore()
  }
}

async function stage3d(model: boolean) {
  const host = document.createElement('div')
  host.style.cssText = `width:${W}px;height:${H}px`
  document.body.append(host)
  let pending = false
  THREE.DefaultLoadingManager.onStart = () => (pending = true)
  THREE.DefaultLoadingManager.onLoad = () => (pending = false)
  let stage!: ReturnType<typeof createStage>
  await new Promise<void>((ok, fail) => {
    stage = createStage(host, {
      model,
      onModel: (s) => (s === 'ready' ? ok() : s === 'error' && fail(new Error('Модель рыцаря не загрузилась')))
    })
    if (!model) ok()
  })
  // Текстуры грузятся после модели
  do await new Promise((r) => setTimeout(r, 400))
  while (pending)
  return { stage, canvas: host.querySelector('canvas')! }
}

async function run() {
  const job: Job = await (await fetch('/job')).json()
  W *= job.zoom ?? 1
  H *= job.zoom ?? 1
  for (const id of job.ids) {
    const scene = getScene(id, job)
    const list: Shot[] = shots(scene, job.mid)
    const s3 = job.render === '2d' ? null : await stage3d(job.render === 'model')
    const sheet = document.createElement('canvas')
    sheet.width = W * list.length
    sheet.height = LABEL + (H + 4) * job.views.length
    const c = sheet.getContext('2d')!
    c.fillStyle = '#f8fafc'
    c.fillRect(0, 0, sheet.width, sheet.height)
    c.fillStyle = '#0f172a'
    c.font = '14px sans-serif'
    list.forEach((s, i) => {
      c.fillText(s.label, i * W + 8, 17, W - 16)
      c.fillText(s.caption, i * W + 8, 34, W - 16)
    })
    for (const [row, view] of job.views.entries()) {
      const sc = alone(view) ? withoutOpp(scene) : scene
      const dist = distanceOf(sc)
      if (s3) {
        s3.stage.setScene(sc)
        const yaw = { side: 20, front: 90, back: -90, top: 0 }[view] ?? 20
        const near = view.includes(':') ? view.split(':').map(Number) : null
        if (near) s3.stage.setView(near[0], near[1], (near[2] ?? 1) + 0.15, near[2] ?? 1)
        else if (view === 'top') s3.stage.setView(0, 0.02, dist ? 7 : 5.5)
        else s3.stage.setView(yaw, dist ? 6.2 : 4.8)
      }
      for (const [i, s] of list.entries()) {
        c.save()
        c.translate(i * W, LABEL + row * (H + 4))
        c.beginPath()
        c.rect(0, 0, W - 4, H)
        c.clip()
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, W, H)
        if (s3) {
          s3.stage.render(s.time, true)
          c.drawImage(s3.canvas, 0, 0, W, H)
        } else cell2d(c, sc, view, s.time)
        c.globalAlpha = 1
        c.fillStyle = '#64748b'
        c.fillText(view, 8, H - 8)
        c.restore()
      }
    }
    s3?.stage.dispose()
    const blob = await new Promise<Blob>((r) => sheet.toBlob((b) => r(b!), 'image/png'))
    await fetch(`/shot?id=${encodeURIComponent(id)}`, { method: 'POST', body: blob })
  }
  await fetch('/done', { method: 'POST', body: '' })
}
run().catch((e) => fetch('/done', { method: 'POST', body: String(e?.stack ?? e) }))
