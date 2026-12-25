import type { Frame, HitZone, Pose, Scene } from '../fencing/types'
import { BIND, inGuard, millPhases, oppIdle, pose } from '../fencing/poses'
import { moveX } from '../fencing/layout'
import { GUARD_POSE } from '../fencing/variants'
import { G } from '../fencing/germanPoses'
import { F } from '../fencing/fiorePoses'
import { FE } from '../fencing/feintPoses'
import type { Tradition } from '../models/hema'

/**
 * Шаги серий атак. Каждый шаг начинается в определённой ситуации (state) и переводит бой
 * в новую — так конструктор предлагает только осмысленные продолжения.
 */
export type ComboState =
  | 'distance' // на дистанции, в стойках
  | 'bind' // связка, противник держит ровно
  | 'bindStrong' // связка, противник жёстко давит
  | 'wound' // навили клинок высоко в связке
  | 'blocked' // противник закрылся клинком сверху
  | 'opened' // клинок противника сбит в сторону или к земле
  | 'zwerchBlocked' // противник закрылся от Zwerchhau
  | 'close' // после попадания: близко, противник сбит
  | 'mill' // крутим мельницу
  | 'end' // бросок — серия окончена

export const STATE_LABEL: Record<ComboState, string> = {
  distance: 'На дистанции',
  bind: 'Связка',
  bindStrong: 'Противник давит в связке',
  wound: 'Клинок навит в связке',
  blocked: 'Противник закрылся блоком',
  opened: 'Клинок противника сбит — он открыт',
  zwerchBlocked: 'Противник закрылся от Zwerchhau',
  close: 'Близко после попадания',
  mill: 'Мельница крутится',
  end: 'Противник брошен — серия окончена'
}

interface StepFrame {
  /** Незаданная поза — боец остаётся как был */
  me?: Pose
  opp?: Pose
  caption: string
  dur?: number
  hold?: number
  hit?: boolean
  /** Куда приходит удар; без указания — в голову */
  zone?: HitZone
  bind?: boolean
}

export interface ComboStep {
  id: string
  label: string
  /** Чей шаг: ваше действие или реакция противника */
  actor: 'me' | 'opp'
  /** id термина учебника */
  technique?: string
  /** Школа шага; без неё — общий для всех */
  traditions?: Tradition[]
  from: ComboState[]
  to: ComboState
  /** Коротко: что делает шаг и зачем */
  hint: string
  frames: StepFrame[]
  /** Клинок прошёл над головой, и углы последней позы записаны «через спину» — см. turned() */
  overBack?: boolean
}

// ── Дополнительные позы ──────────────────────────────────────────────
const Q = {
  /** Durchwechseln из связки: остриё ныряет под его клинок и выходит с другой стороны */
  changeUnder: pose({ leg: 'right', x: 0.2, hilt: [0.42, 1.3, 0.1], pitch: -24, yaw: 6, lean: 6, torsoYaw: 0 }),
  changeHit: pose({ leg: 'right', x: 0.39, hilt: [0.56, 1.44, -0.14], pitch: 7, yaw: 5, lean: 12, torsoYaw: -6 }),
  oppChanged: pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.25, 0.06], pitch: 2, yaw: -8.5, lean: 10, torsoYaw: -6 }),
  /** Клинок противника сбит к земле — открыты голова и грудь */
  fendenteOpen: pose({ leg: 'right', x: 0.4, z: -0.12, hilt: [0.56, 1.52, 0.04], pitch: 5, yaw: -1, lean: 14, torsoYaw: -8 }),
  puntaOpen: pose({ leg: 'right', x: 0.3, z: -0.12, hilt: [0.62, 1.24, 0.08], pitch: 7, yaw: -2, lean: 14, torsoYaw: -4 }),
  /** Соттано под поднятую защиту: снизу идёт длинное лезвие */
  sottanoUnder: { ...G.unterhauUnder, roll: 180 }
}
const MILL = millPhases(0, true)
const DIST: ComboState[] = ['distance']
const ANY_ACTIVE: ComboState[] = ['distance', 'bind', 'bindStrong', 'wound', 'blocked', 'opened', 'zwerchBlocked', 'close', 'mill']
const GERMAN: Tradition[] = ['lichtenauer', 'meyer']
const FIORE: Tradition[] = ['fiore']

export const STEPS: ComboStep[] = [
  // ── Начало: с дистанции ──
  {
    id: 'oberhau',
    traditions: GERMAN,
    label: 'Удар сверху',
    actor: 'me',
    technique: 'oberhau',
    from: ['distance', 'close'],
    to: 'blocked',
    hint: 'Сильный первый удар (Vorschlag): противник вынужден закрыться.',
    frames: [
      { me: inGuard('vomTag', { x: 0.05 }), caption: 'Замах в Vom Tag', dur: 0.45, hold: 0.05 },
      { me: G.parry.me, opp: G.parry.opp, bind: true, caption: 'Удар сверху — противник подставляет клинок' }
    ]
  },
  {
    id: 'zornhau',
    traditions: GERMAN,
    label: 'Zornhau навстречу',
    actor: 'me',
    technique: 'zornhau',
    from: DIST,
    to: 'bind',
    hint: 'Противник бьёт сверху — удар гнева сбивает его клинок, связка.',
    frames: [
      { me: inGuard('vomTagShoulder'), opp: G.oberhauMid, caption: 'Противник бьёт сверху…', dur: 0.4, hold: 0.05 },
      { me: BIND.striker, opp: BIND.bound, bind: true, caption: '…Zornhau навстречу — связка' }
    ]
  },
  {
    id: 'zwerchR',
    traditions: GERMAN,
    label: 'Zwerchhau справа',
    actor: 'me',
    technique: 'zwerchhau',
    from: ['distance', 'close'],
    to: 'zwerchBlocked',
    hint: 'Горизонтальный удар в левую сторону головы; противник закрывается.',
    frames: [
      { me: G.zwerchWind, caption: 'Руки над головой…', dur: 0.35, hold: 0.05 },
      { me: G.zwerchParried.me, opp: G.zwerchParried.opp, bind: true, caption: '…Zwerchhau справа — противник закрыл левую сторону' }
    ]
  },
  {
    id: 'krumphau',
    traditions: GERMAN,
    label: 'Krumphau по клинку',
    actor: 'me',
    technique: 'krumphau',
    from: DIST,
    to: 'bind',
    hint: 'Противник бьёт сверху: шаг вправо и кривой удар по плоскости его клинка. Дальше — навить и уколоть.',
    frames: [
      { opp: G.oberhauMid, caption: 'Противник бьёт сверху…', dur: 0.4, hold: 0.05 },
      { me: G.krumpFlat.me, opp: G.krumpFlat.opp, bind: true, caption: '…Krumphau с шагом вправо: удар падает на плоскость его клинка' }
    ]
  },
  {
    id: 'schielhau',
    traditions: GERMAN,
    label: 'Schielhau',
    actor: 'me',
    technique: 'schielhau',
    from: DIST,
    to: 'close',
    hint: 'Противник держит остриё вперёд — короткое лезвие ложится на его клинок, остриё идёт в шею.',
    frames: [
      { opp: inGuard('langort'), caption: 'Противник в Langort', dur: 0.4, hold: 0.2 },
      { me: G.schielBlade.me, opp: G.schielBlade.opp, bind: true, caption: 'Короткое лезвие приходит сверху на его клинок…', dur: 0.38, hold: 0.05 },
      { me: G.schiel.me, opp: G.schiel.opp, hit: true, bind: true, caption: '…и остриё, не отрываясь от него, входит в шею', dur: 0.3 }
    ]
  },
  {
    id: 'scheitelhau',
    traditions: GERMAN,
    label: 'Scheitelhau',
    actor: 'me',
    technique: 'scheitelhau',
    from: DIST,
    to: 'close',
    hint: 'Против Alber — вертикальный удар на полной длине.',
    frames: [
      { opp: inGuard('alber'), caption: 'Противник в Alber', dur: 0.4, hold: 0.2 },
      { me: G.scheitel.me, opp: G.scheitel.opp, hit: true, caption: 'Scheitelhau в голову: меч из Alber не успевает' }
    ]
  },
  {
    id: 'nachreisen',
    traditions: GERMAN,
    label: 'Удар вдогонку',
    actor: 'me',
    technique: 'nachreisen',
    from: DIST,
    to: 'close',
    hint: 'Противник делает большой замах — удар, пока его меч сзади.',
    frames: [
      { opp: G.bigWindup, caption: 'Противник заносит меч', dur: 0.5, hold: 0.05 },
      { me: G.nachreisen, hit: true, caption: 'Удар вдогонку в открытую голову' }
    ]
  },
  {
    id: 'absetzen',
    traditions: GERMAN,
    label: 'Absetzen',
    actor: 'me',
    technique: 'absetzen',
    from: DIST,
    to: 'close',
    hint: 'Противник колет — отвести укол и уколоть одновременно.',
    frames: [
      { me: G.absetzenLowBind.me, opp: G.absetzenLowBind.opp, bind: true, caption: 'Его укол отводится коротким лезвием…', dur: 0.4, hold: 0.1 },
      { me: G.absetzenLow.me, opp: G.absetzenLow.opp, hit: true, bind: true, caption: '…и шаг правой: остриё входит в лицо', dur: 0.32 }
    ]
  },
  {
    id: 'muehle',
    label: 'Мельница',
    actor: 'me',
    technique: 'muehle',
    from: DIST,
    to: 'mill',
    hint: 'Непрерывные восьмёрки с шагом — давят и держат противника.',
    frames: [
      { me: MILL.cutR, caption: 'Мельница: удар справа…', dur: 0.3, hold: 0 },
      { me: MILL.backL, caption: '…назад…', dur: 0.3, hold: 0 },
      { me: MILL.upL, caption: '…над левым плечом…', dur: 0.3, hold: 0 },
      { me: MILL.cutL, caption: '…удар слева с шагом…', dur: 0.3, hold: 0 },
      { me: MILL.backR, caption: '…вращение продолжается', dur: 0.3, hold: 0 },
      { me: MILL.upR, caption: 'Мельница надвигается', dur: 0.3, hold: 0.1 }
    ]
  },
  {
    id: 'stich',
    label: 'Укол',
    actor: 'me',
    technique: 'stich',
    from: ['distance', 'close', 'mill'],
    to: 'close',
    hint: 'Самое короткое действие — остриё по прямой.',
    frames: [{ me: G.stichLow, opp: oppIdle(), hit: true, caption: 'Укол в лицо', dur: 0.35 }]
  },

  // ── В связке ──
  {
    id: 'oppPress',
    label: 'Противник давит',
    actor: 'opp',
    from: ['bind'],
    to: 'bindStrong',
    hint: 'Реакция: противник жёстко давит на клинок.',
    frames: [{ opp: BIND.strong, me: BIND.striker, bind: true, caption: 'Противник жёстко давит в связке' }]
  },
  {
    id: 'zornort',
    traditions: GERMAN,
    label: 'Остриё в лицо (Zornort)',
    actor: 'me',
    technique: 'zornhau',
    from: ['bind'],
    to: 'close',
    hint: 'Противник мягок в связке — просто колем вперёд.',
    frames: [{ me: BIND.zornort, opp: BIND.deflected, hit: true, bind: true, caption: 'Мягкая связка — остриё в лицо' }]
  },
  {
    id: 'winden',
    traditions: GERMAN,
    label: 'Навить (Winden)',
    actor: 'me',
    technique: 'winden',
    from: ['bind', 'bindStrong'],
    to: 'wound',
    hint: 'Рукоять вверх, клинок не теряет контакт, остриё сверху к лицу.',
    frames: [{ me: BIND.wind, opp: BIND.pushed, bind: true, caption: 'Навивание: рукоять поднимается в Ochs' }]
  },
  {
    id: 'windStich',
    traditions: GERMAN,
    label: 'Укол сверху',
    actor: 'me',
    technique: 'winden',
    from: ['wound'],
    to: 'close',
    hint: 'Из навивания остриё идёт сверху в лицо.',
    frames: [{ me: BIND.windHit, opp: BIND.pushed, hit: true, bind: true, caption: 'Укол сверху в лицо' }]
  },
  {
    id: 'duplieren',
    traditions: GERMAN,
    label: 'Duplieren',
    actor: 'me',
    technique: 'duplieren',
    from: ['bindStrong', 'blocked'],
    to: 'close',
    hint: 'Он твёрд — не отходя от клинка, удар за ним в голову: руки скрещены, навершие под правой рукой.',
    frames: [{ me: G.duplieren, hit: true, caption: 'Duplieren: длинное лезвие уходит за его клинок' }]
  },
  {
    id: 'mutieren',
    traditions: GERMAN,
    label: 'Mutieren',
    actor: 'me',
    technique: 'mutieren',
    from: ['bind', 'wound'],
    to: 'close',
    hint: 'Он мягок в связке, а верх закрыт — остриё уходит поверх его клинка в нижнюю зону.',
    frames: [
      { me: G.mutWind.me, opp: G.mutWind.opp, bind: true, caption: 'Руки вверх, меч переваливается через его клинок…', dur: 0.35, hold: 0.05 },
      { me: G.mutieren.me, opp: G.mutieren.opp, hit: true, zone: 'body', bind: true, caption: '…укол в нижнюю зону' }
    ]
  },
  {
    id: 'zucken',
    traditions: GERMAN,
    label: 'Zucken',
    actor: 'me',
    technique: 'zucken',
    from: ['bindStrong'],
    to: 'close',
    hint: 'Рывок назад — его давление проваливается, укол с другой стороны.',
    frames: [
      { me: G.zuckBack, opp: G.strongFalls, caption: 'Рывок назад…', dur: 0.3, hold: 0.05 },
      { me: G.zucken, hit: true, caption: '…укол с другой стороны' }
    ]
  },
  {
    id: 'abnehmen',
    traditions: GERMAN,
    label: 'Abnehmen',
    actor: 'me',
    technique: 'abnehmen',
    from: ['bindStrong'],
    to: 'close',
    hint: 'Снять клинок вверх и рубить с другой стороны.',
    frames: [
      { me: G.abnUp, caption: 'Клинок снимается вверх…', dur: 0.3, hold: 0.05 },
      { me: G.abnehmen, opp: G.strongFalls, hit: true, caption: '…удар в голову с другой стороны' }
    ]
  },
  {
    id: 'durchwechseln',
    traditions: GERMAN,
    label: 'Durchwechseln',
    actor: 'me',
    technique: 'durchwechseln',
    from: ['bind', 'bindStrong'],
    to: 'close',
    hint: 'Он занят вашим клинком, а не телом: остриё уходит под его меч и колет с другой стороны.',
    frames: [
      { me: Q.changeUnder, caption: 'Остриё ныряет под его клинок…', dur: 0.35, hold: 0.05 },
      { me: Q.changeHit, opp: Q.oppChanged, hit: true, caption: '…укол с другой стороны' }
    ]
  },
  {
    id: 'durchlaufen',
    traditions: GERMAN,
    label: 'Durchlaufen (бросок)',
    actor: 'me',
    technique: 'durchlaufen',
    from: ['bindStrong'],
    to: 'end',
    hint: 'Противник высоко давит — пройти под руками и бросить.',
    frames: [
      { me: G.runUnder.me, opp: G.runUnder.opp, caption: 'Нырок под его правую руку…', dur: 0.45, hold: 0.1 },
      { me: G.runBehind.me, opp: G.runBehind.opp, caption: '…правая нога — за его правую…', dur: 0.4, hold: 0.1 },
      { me: G.runThrow.me, opp: G.runThrow.opp, caption: '…бросок назад через бедро', dur: 0.45 }
    ]
  },

  // ── После блока и попадания ──
  {
    id: 'zwerchL',
    traditions: GERMAN,
    label: 'Zwerchhau слева',
    actor: 'me',
    technique: 'zwerchhau',
    from: ['zwerchBlocked', 'blocked', 'close'],
    to: 'close',
    hint: 'Он закрыл левую сторону — поперечный удар приходит в правую.',
    overBack: true,
    frames: [
      { me: FE.windLeft, caption: 'Клинок проходит над головой на другую сторону…', dur: 0.35, hold: 0 },
      { me: G.zwerchLeft, opp: G.zwerchParried.opp, hit: true, caption: '…шаг левой и Zwerchhau слева в голову', dur: 0.36 }
    ]
  },
  {
    id: 'zwerchLow',
    traditions: GERMAN,
    label: 'Zwerchhau в нижнюю зону',
    actor: 'me',
    technique: 'zwerchhau',
    from: ['zwerchBlocked', 'blocked', 'close'],
    to: 'close',
    hint: 'Он закрывает голову — поперечный удар уходит вниз, рукоять остаётся над головой.',
    frames: [
      { me: FE.pullBack, caption: 'Рукоять остаётся наверху, клинок уходит назад…', dur: 0.35, hold: 0 },
      { me: FE.hitLow, opp: G.zwerchParried.opp, hit: true, zone: 'body', caption: '…Zwerchhau в нижнюю зону', dur: 0.36 }
    ]
  },
  {
    id: 'unterhau',
    traditions: GERMAN,
    label: 'Удар снизу',
    actor: 'me',
    technique: 'unterhau',
    from: ['blocked', 'zwerchBlocked', 'close'],
    to: 'close',
    hint: 'Противник закрыл верх — удар снизу по рукам (Nachschlag).',
    frames: [
      { me: inGuard('wechsel', { x: 0.3 }), opp: G.parry.opp, caption: 'Он держит верх закрытым — клинок уходит вниз…', dur: 0.35, hold: 0.05 },
      { me: G.unterhauUnder, hit: true, zone: 'arms', caption: '…удар снизу по рукам' }
    ]
  },
  {
    id: 'schnitt',
    traditions: GERMAN,
    label: 'Срез по рукам',
    actor: 'me',
    technique: 'schnitt',
    from: ['bind', 'blocked', 'close'],
    to: 'close',
    hint: 'Он снимает меч для нового удара — длинное лезвие падает на обе руки и отжимает их.',
    frames: [
      { me: G.leaves.me, opp: G.leaves.opp, caption: 'Он снимает клинок, чтобы ударить с другой стороны…', dur: 0.35, hold: 0.05 },
      { me: G.sliceTop.me, opp: G.sliceTop.opp, caption: '…длинное лезвие падает на обе его руки…', dur: 0.3, hold: 0.2 },
      { me: G.slicePress.me, opp: G.slicePress.opp, caption: '…верхний срез отжимает их вниз' }
    ]
  },
  {
    id: 'muehleStich',
    label: 'Выход из мельницы уколом',
    actor: 'me',
    technique: 'muehle',
    from: ['mill'],
    to: 'close',
    hint: 'Посреди вращения — резко в укол: противник ждёт дугу.',
    frames: [{ me: moveX(G.stichLong, 0.33), hit: true, caption: 'Мельница обрывается уколом', dur: 0.3 }]
  },

  // ── Финты ──
  {
    id: 'fehler',
    label: 'Fehler: показ сверху, Zwerchhau вниз',
    actor: 'me',
    technique: 'fehler',
    traditions: GERMAN,
    from: ['distance'],
    to: 'close',
    hint: 'Показать удар в голову и ударить в открывшуюся нижнюю зону.',
    frames: [
      { me: inGuard('vomTag'), caption: 'Vom Tag', dur: 0.35, hold: 0.05 },
      { me: FE.showHigh, opp: FE.oppCoverHigh, caption: 'Показ удара в голову — противник закрывается…', dur: 0.35, hold: 0.05 },
      { me: FE.pullBack, caption: '…удар отдёрнут, рукоять остаётся наверху…', dur: 0.28, hold: 0.05 },
      { me: FE.hitLow, hit: true, zone: 'body', caption: '…Zwerchhau с шагом в нижнюю зону', dur: 0.32 }
    ]
  },
  {
    id: 'doppelfehler',
    label: 'Doppelfehler: показ, удар, удвоение',
    actor: 'me',
    technique: 'doppelfehler',
    traditions: GERMAN,
    from: ['distance'],
    to: 'close',
    hint: 'Показать Zwerchhau слева от него, ударить справа, а если он закрылся и там — клинок за его меч.',
    overBack: true,
    frames: [
      { me: FE.windRight, caption: 'Рукоять перед головой', dur: 0.3, hold: 0 },
      { me: FE.showRight, opp: FE.oppCoverLeft, caption: 'Показ в левую сторону головы — он закрывает её…', dur: 0.3, hold: 0.05 },
      { me: FE.windLeft, caption: '…удар отдёрнут, меч проходит над головой…', dur: 0.34, hold: 0 },
      { me: FE.hitLeft, opp: FE.oppCoverRight, bind: true, caption: '…прыжок левой и удар в правую — он успел и туда…', dur: 0.34, hold: 0.2 },
      { me: FE.duplLeft, opp: FE.oppCoverTurned, hit: true, caption: '…Duplieren: короткое лезвие за его мечом — в лицо', dur: 0.36 }
    ]
  },

  // ── Фиоре ──
  {
    id: 'fendente',
    label: 'Фенденте',
    actor: 'me',
    technique: 'fendente',
    traditions: FIORE,
    from: ['distance'],
    to: 'blocked',
    hint: 'Удар сверху с шагом — противник закрывается.',
    frames: [
      { me: inGuard('donna'), caption: 'Меч на плече — Posta di Donna', dur: 0.4, hold: 0.05 },
      { me: G.parry.me, opp: G.parry.opp, bind: true, caption: 'Фенденте — противник подставляет клинок' }
    ]
  },
  {
    id: 'sottano',
    label: 'Соттано под защиту',
    actor: 'me',
    technique: 'sottano',
    traditions: FIORE,
    from: ['blocked'],
    to: 'close',
    hint: 'Верх закрыт — удар снизу по рукам.',
    frames: [
      { me: inGuard('mezzaPorta', { x: 0.3 }), caption: 'Клинок уходит вниз — Mezza Porta di Ferro…', dur: 0.32, hold: 0.05 },
      { me: Q.sottanoUnder, hit: true, zone: 'arms', caption: '…соттано по рукам снизу' }
    ]
  },
  {
    id: 'fendenteHit',
    label: 'Фенденте в голову',
    actor: 'me',
    technique: 'fendente',
    traditions: FIORE,
    from: ['opened', 'close'],
    to: 'close',
    hint: 'Противник открыт — удар сверху в голову или по рукам.',
    frames: [
      { me: inGuard('donnaRise', { leg: 'right', x: 0.35 }), caption: 'Меч поднимается…', dur: 0.3, hold: 0.05 },
      { me: Q.fendenteOpen, hit: true, caption: '…фенденте в голову' }
    ]
  },
  {
    id: 'puntaPetto',
    label: 'Укол в грудь',
    actor: 'me',
    technique: 'punta',
    traditions: FIORE,
    from: ['opened'],
    to: 'close',
    hint: 'Остриё уже на линии — колем, пока он не вернул меч.',
    frames: [{ me: Q.puntaOpen, hit: true, zone: 'body', caption: 'Пунта в грудь', dur: 0.32 }]
  },
  {
    id: 'sottoBarba',
    label: 'Снизу под бороду',
    actor: 'me',
    technique: 'rompere-di-punta',
    traditions: FIORE,
    from: ['opened'],
    to: 'close',
    hint: 'Его клинок у земли — короткое лезвие сразу возвращается снизу вверх.',
    frames: [{ me: F.rompereHit, hit: true, caption: 'Коротким лезвием снизу под бороду', dur: 0.32 }]
  },
  {
    id: 'dentePunta',
    label: 'Укол снизу (Dente)',
    actor: 'me',
    technique: 'punta',
    traditions: FIORE,
    from: ['distance'],
    to: 'close',
    hint: 'Из Dente di Zenghiaro — укол снизу вверх в лицо.',
    frames: [
      { me: inGuard('dente'), caption: 'Dente di Zenghiaro', dur: 0.4, hold: 0.1 },
      { me: F.dentePunta, hit: true, caption: 'Укол снизу вверх, как бьёт кабан' }
    ]
  },
  {
    id: 'scambio',
    label: 'Scambiar de punta',
    actor: 'me',
    technique: 'scambiar-di-punta',
    traditions: FIORE,
    from: ['distance'],
    to: 'close',
    hint: 'Противник колет — шаг с линии и свой укол поверх его клинка.',
    frames: [
      { opp: F.oppThrust, caption: 'Противник колет…', dur: 0.4, hold: 0.05 },
      { me: F.scambio, opp: F.oppThrustDeflected, hit: true, bind: true, caption: '…руки низко, остриё высоко — обмен уколами' }
    ]
  },
  {
    id: 'rompere',
    label: 'Rompere de punta',
    actor: 'me',
    technique: 'rompere-di-punta',
    traditions: FIORE,
    from: ['distance'],
    to: 'opened',
    hint: 'Противник колет — удар сверху сбивает остриё к земле.',
    frames: [
      { me: F.rompereRise, opp: F.oppThrust, caption: 'Противник колет — руки идут высоко…', dur: 0.4, hold: 0 },
      { me: F.rompere, opp: F.oppBeatenLow, bind: true, caption: '…укол сломан: клинок сбит к земле' }
    ]
  },
  {
    id: 'villano',
    label: 'Против colpo di villano',
    actor: 'me',
    technique: 'colpo-di-villano',
    traditions: FIORE,
    from: ['distance'],
    to: 'opened',
    hint: 'Сильный удар без искусства — встретить серединой и дать скатиться.',
    frames: [
      { me: F.villanoWait, opp: F.villanoWind, caption: 'Узкая стойка, левая впереди. Он замахивается со всей силы…', dur: 0.45, hold: 0.05 },
      { me: F.villanoMeet, opp: F.villanoMid, bind: true, caption: '…левая с линии, правая наискось: клинок встречен серединой…', dur: 0.32, hold: 0.1 },
      { opp: F.villanoDown, caption: '…и скатывается к земле', dur: 0.3 }
    ]
  },
  {
    id: 'incrosa',
    label: 'Скрестить серединой',
    actor: 'me',
    technique: 'incrosare',
    traditions: FIORE,
    from: ['distance'],
    to: 'bind',
    hint: 'Противник бьёт сверху — встречаем серединой клинка.',
    frames: [
      { opp: F.villanoWind, caption: 'Противник бьёт сверху…', dur: 0.4, hold: 0.05 },
      { me: F.incrosa, opp: F.oppIncrosa, bind: true, caption: '…клинки скрещены серединой' }
    ]
  },
  {
    id: 'incrosaPassa',
    label: 'По рукам и укол в грудь',
    actor: 'me',
    technique: 'incrosare',
    traditions: FIORE,
    from: ['bind'],
    to: 'close',
    hint: 'Широкая игра: клинок скользит по рукам, шаг с линии, укол.',
    frames: [
      { me: F.incrosaArms, caption: 'Клинок скользит по его рукам…', dur: 0.3, hold: 0.1 },
      { me: F.incrosaPetto, hit: true, zone: 'body', caption: '…шаг с линии и укол в грудь' }
    ]
  },
  {
    id: 'pomo',
    label: 'Удар навершием',
    actor: 'me',
    technique: 'colpo-di-pomo',
    traditions: FIORE,
    from: ['bindStrong', 'bind'],
    to: 'close',
    hint: 'Тесная игра: шаг вплотную, навершие в лицо.',
    frames: [
      { me: F.stretto, opp: F.oppStretto, bind: true, caption: 'Он давит — клинки скрещены у гард…', dur: 0.4, hold: 0.1 },
      { me: F.pomo, opp: F.oppPomoHit, caption: '…шаг левой вплотную, навершие в лицо' }
    ]
  },

  {
    id: 'puntaFalsa',
    label: 'Ложный укол',
    actor: 'me',
    technique: 'punta-falsa',
    traditions: FIORE,
    from: ['distance'],
    to: 'close',
    hint: 'Показать средний удар в голову, перевести клинок и уколоть полумечом.',
    frames: [
      { me: inGuard('donna'), caption: 'Posta di Donna', dur: 0.35, hold: 0.1 },
      { me: FE.swingMezzano, caption: 'Показ среднего удара в голову…', dur: 0.35, hold: 0 },
      { me: FE.showMezzano, opp: FE.oppCoverMezzano, bind: true, caption: '…противник закрывается, клинок слегка бьёт по его мечу…', dur: 0.32, hold: 0.05 },
      { me: FE.halfTurn, caption: '…клинок уходит на другую сторону, левая рука берёт его посередине…', dur: 0.5, hold: 0.05 },
      { me: FE.halfThrust, hit: true, caption: '…укол полумечом в горло' }
    ]
  },

  // ── Разрыв ──
  {
    id: 'reset',
    label: 'Разорвать дистанцию',
    actor: 'me',
    from: ANY_ACTIVE.filter((s) => s !== 'distance'),
    to: 'distance',
    hint: 'Отойти в стойку и начать заново.',
    frames: [{ me: inGuard('pflug', { x: -0.2 }), opp: oppIdle(), caption: 'Отход на дистанцию', dur: 0.5 }]
  }
]

export const stepById = (id: string) => STEPS.find((s) => s.id === id)

/** Какие шаги можно сделать в ситуации */
export const nextSteps = (state: ComboState, tradition?: Tradition | null) =>
  STEPS.filter((s) => s.from.includes(state) && (!tradition || !s.traditions || s.traditions.includes(tradition)))

export interface ComboMark {
  frame: number
  label: string
  side: 'red' | 'blue'
  note?: string
}

export interface BuiltCombo {
  scene: Scene
  marks: ComboMark[]
  state: ComboState
  /** Индекс первого шага, который нельзя сделать из предыдущей ситуации */
  invalidAt: number | null
}

/**
 * После шага с overBack клинок смотрит вперёд, но угол записан «через спину». Следующие шаги пишем в том же
 * отсчёте, иначе клинок отмотал бы оборот назад. count — сколько таких шагов уже было.
 */
const turned = (p: Pose, count: number): Pose =>
  count ? { ...p, pitch: count % 2 ? 180 - p.pitch : p.pitch, yaw: p.yaw + 180 * count, roll: (p.roll ?? 0) + 180 * count } : p

/** Собирает серию в одну сцену для проигрывания */
export function buildCombo(startGuard: string, stepIds: string[]): BuiltCombo {
  let me: Pose = inGuard(GUARD_POSE[startGuard] ?? 'vomTag')
  let opp: Pose = oppIdle()
  const frames: Frame[] = [{ me, opp, hold: 0.6, caption: 'Исходная позиция' }]
  const marks: ComboMark[] = []
  let state: ComboState = 'distance'
  let turns = 0
  let invalidAt: number | null = null

  stepIds.forEach((id, i) => {
    const step = stepById(id)
    if (!step || invalidAt !== null) return
    if (!step.from.includes(state)) {
      invalidAt = i
      return
    }
    marks.push({
      frame: frames.length,
      label: step.label,
      side: step.actor === 'me' ? 'red' : 'blue',
      note: step.actor === 'opp' ? 'реакция противника' : undefined
    })
    step.frames.forEach((f, k) => {
      me = f.me ? turned(f.me, turns) : me
      opp = f.opp ?? opp
      const last = k === step.frames.length - 1
      frames.push({
        me,
        opp,
        caption: f.caption,
        dur: f.dur ?? 0.45,
        hold: f.hold ?? (last ? 0.5 : 0.3),
        hit: f.hit ? 'me' : undefined,
        zone: f.zone,
        bind: f.bind
      })
    })
    if (step.overBack) turns++
    state = step.to
  })

  return { scene: { distance: 2.3, poster: 0, frames }, marks, state, invalidAt }
}
