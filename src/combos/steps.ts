import type { Frame, Pose, Scene } from '../fencing/types'
import { inGuard, millPhases, oppIdle, pose } from '../fencing/poses'
import { GUARD_POSE } from '../fencing/variants'
import { P } from '../simulator/graph'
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
}

// ── Дополнительные позы ──────────────────────────────────────────────
const Q = {
  krumpBind: pose({ leg: 'right', x: 0.55, z: 0.2, hilt: [0.6, 1.6, -0.15], pitch: -12, yaw: -20, roll: -30, lean: 12, torsoYaw: -20 }),
  dwUnder: pose({ x: 0.2, hilt: [0.42, 1.24, 0.16], pitch: -28, yaw: 26, lean: 8, torsoYaw: 8 }),
  dwHit: pose({ leg: 'right', x: 0.42, hilt: [0.55, 1.5, -0.12], pitch: 4, yaw: -2, lean: 12, torsoYaw: 0 }),
  zwerchWindL: pose({ leg: 'left', x: 0.35, hilt: [0.06, 1.74, -0.3], pitch: 6, yaw: -150, roll: -90, lean: 2, torsoYaw: -30 }),
  zwerchHitL: pose({ leg: 'left', x: 0.55, z: -0.15, hilt: [0.42, 1.78, -0.12], pitch: -6, yaw: 24, roll: -90, lean: 8, torsoYaw: 16 }),
  oppBlockLow: pose({ x: 0.3, hilt: [0.3, 1.7, -0.05], pitch: 10, yaw: 70, roll: 90, lean: 2, torsoYaw: -8 }),
  oberWind: pose({ leg: 'left', x: 0.05, hilt: [0.02, 1.78, 0.06], pitch: 98, lean: 2 }),
  cutOnArms: pose({ leg: 'right', x: 0.48, hilt: [0.6, 1.35, 0], pitch: -24, yaw: -14, lean: 16, torsoYaw: -8 }),
  armsPressed: pose({ leg: 'right', x: 0.2, hilt: [0.35, 1.15, 0.02], pitch: 6, lean: 6, torsoYaw: -6 }),
  millThrust: pose({ x: 0.75, hilt: [0.62, 1.42, 0.02], pitch: -4, lean: 16, torsoYaw: 4 }),
  oppSchielTarget: inGuard('langort'),
  schielHit: pose({ leg: 'right', x: 0.6, hilt: [0.55, 1.62, 0.04], pitch: -22, yaw: 6, roll: 180, lean: 12, torsoYaw: -6 }),
  schielOpp: pose({ hilt: [0.6, 1.22, 0.02], pitch: -18, yaw: 14, lean: 10, torsoYaw: 4 }),
  scheitelHit: pose({ leg: 'right', x: 0.45, hilt: [0.62, 1.5, 0], pitch: 5, lean: 14, torsoYaw: -8 }),
  oppStichAttack: pose({ x: 0.3, hilt: [0.5, 1.5, 0.08], pitch: -6, yaw: 16, lean: 10, torsoYaw: 14 })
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
      { me: Q.oberWind, caption: 'Замах в Vom Tag', dur: 0.45, hold: 0.05 },
      { me: P.onBlock, opp: P.blockClose, bind: true, caption: 'Удар сверху — противник подставляет клинок' }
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
      { me: P.vomTag, opp: P.oberhauMid, caption: 'Противник бьёт сверху…', dur: 0.4, hold: 0.05 },
      { me: P.bindStriker, opp: P.bindBound, bind: true, caption: '…Zornhau навстречу — связка' }
    ]
  },
  {
    id: 'zwerchR',
    traditions: GERMAN,
    label: 'Zwerchhau справа',
    actor: 'me',
    technique: 'zwerchhau',
    from: ['distance', 'close', 'blocked'],
    to: 'zwerchBlocked',
    hint: 'Горизонтальный удар в левую сторону головы; противник закрывается.',
    frames: [
      { me: P.zwerchWind, caption: 'Руки над головой…', dur: 0.35, hold: 0.05 },
      { me: P.zwerchHit, opp: P.blockClose, bind: true, caption: '…Zwerchhau справа — противник закрылся' }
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
    hint: 'Противник в Ochs: шаг вправо и кривой удар по его клинку.',
    frames: [
      { opp: inGuard('ochs'), caption: 'Противник в Ochs', dur: 0.4, hold: 0.2 },
      { me: Q.krumpBind, bind: true, caption: 'Krumphau со шагом вправо — клинки связаны' }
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
    hint: 'Противник держит остриё вперёд — косой удар поверх клинка в плечо.',
    frames: [
      { opp: Q.oppSchielTarget, caption: 'Противник в Langort', dur: 0.4, hold: 0.2 },
      { me: Q.schielHit, opp: Q.schielOpp, hit: true, caption: 'Schielhau коротким лезвием в плечо' }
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
      { me: Q.scheitelHit, hit: true, caption: 'Scheitelhau в голову' }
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
      { opp: inGuard('zornhut', { x: 0.1 }), caption: 'Противник заносит меч', dur: 0.5, hold: 0.05 },
      { me: P.nachreisen, hit: true, caption: 'Удар вдогонку в открытую голову' }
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
      { me: P.absetzenBind, opp: Q.oppStichAttack, bind: true, caption: 'Его укол отводится…', dur: 0.4 },
      { me: P.absetzenHit, opp: P.stichPushed, hit: true, caption: '…а остриё входит в лицо' }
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
    frames: [{ me: P.ansetzen, hit: true, caption: 'Укол в корпус', dur: 0.35 }]
  },

  // ── В связке ──
  {
    id: 'oppPress',
    label: 'Противник давит',
    actor: 'opp',
    from: ['bind'],
    to: 'bindStrong',
    hint: 'Реакция: противник жёстко давит на клинок.',
    frames: [{ opp: P.strongPress, me: P.bindStriker, bind: true, caption: 'Противник жёстко давит в связке' }]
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
    frames: [{ me: P.zornort, opp: P.boundDeflected, hit: true, caption: 'Мягкая связка — остриё в лицо' }]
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
    frames: [{ me: P.windHigh, bind: true, caption: 'Навивание: рукоять поднимается в Ochs' }]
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
    frames: [{ me: P.windHit, hit: true, caption: 'Укол сверху в лицо' }]
  },
  {
    id: 'duplieren',
    traditions: GERMAN,
    label: 'Duplieren',
    actor: 'me',
    technique: 'duplieren',
    from: ['bindStrong', 'blocked'],
    to: 'close',
    hint: 'Короткое лезвие за клинок противника в голову.',
    frames: [{ me: P.duplHit, hit: true, caption: 'Duplieren: короткое лезвие за его клинок' }]
  },
  {
    id: 'mutieren',
    traditions: GERMAN,
    label: 'Mutieren',
    actor: 'me',
    technique: 'mutieren',
    from: ['bindStrong', 'wound'],
    to: 'close',
    hint: 'Наверху закрыто — остриё уходит в нижнее отверстие.',
    frames: [
      { me: P.mutWind, bind: true, caption: 'Клинок навивается поверх…', dur: 0.35, hold: 0.05 },
      { me: P.mutHit, hit: true, caption: '…укол в нижнее отверстие' }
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
      { me: P.zuckBack, opp: P.strongFalls, caption: 'Рывок назад…', dur: 0.3, hold: 0.05 },
      { me: P.zuckHit, hit: true, caption: '…укол с другой стороны' }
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
      { me: P.abnUp, opp: P.strongFalls, caption: 'Клинок снимается вверх…', dur: 0.3, hold: 0.05 },
      { me: P.abnHit, hit: true, caption: '…удар в голову с другой стороны' }
    ]
  },
  {
    id: 'durchwechseln',
    traditions: GERMAN,
    label: 'Durchwechseln',
    actor: 'me',
    technique: 'durchwechseln',
    from: ['bind'],
    to: 'close',
    hint: 'Остриё уходит под его клинок и колет с другой стороны.',
    frames: [
      { me: Q.dwUnder, caption: 'Остриё ныряет под его клинок…', dur: 0.35, hold: 0.05 },
      { me: Q.dwHit, hit: true, caption: '…укол с другой стороны' }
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
      { me: P.throwIn, opp: P.clinch, caption: 'Нырок под руки…', dur: 0.4, hold: 0.1 },
      { me: P.throwDone, opp: P.thrown, caption: '…бросок через бедро', dur: 0.45 }
    ]
  },

  // ── После блока и попадания ──
  {
    id: 'zwerchL',
    traditions: GERMAN,
    label: 'Zwerchhau слева',
    actor: 'me',
    technique: 'zwerchhau',
    from: ['zwerchBlocked', 'close'],
    to: 'close',
    hint: 'Закрылся слева — поперечный удар с другой стороны.',
    frames: [
      { me: Q.zwerchWindL, caption: 'Руки переходят на другую сторону…', dur: 0.35, hold: 0.05 },
      { me: Q.zwerchHitL, opp: Q.oppBlockLow, hit: true, caption: '…Zwerchhau слева в голову' }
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
    hint: 'Противник закрыл верх — удар в нижнее отверстие (Nachschlag).',
    frames: [
      { me: P.wechsel, caption: 'Клинок уходит вниз…', dur: 0.35, hold: 0.05 },
      { me: P.unterHit, hit: true, caption: '…удар снизу по рукам и корпусу' }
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
    hint: 'На близкой дистанции — лезвие на руки и вниз.',
    frames: [{ me: Q.cutOnArms, opp: Q.armsPressed, caption: 'Верхний срез: руки противника продавлены вниз' }]
  },
  {
    id: 'muehleStich',
    label: 'Выход из мельницы уколом',
    actor: 'me',
    technique: 'muehle',
    from: ['mill'],
    to: 'close',
    hint: 'Посреди вращения — резко в укол: противник ждёт дугу.',
    frames: [{ me: Q.millThrust, hit: true, caption: 'Мельница обрывается уколом', dur: 0.3 }]
  },

  // ── Финты ──
  {
    id: 'fehler',
    label: 'Fehler: показ сверху, удар снизу',
    actor: 'me',
    technique: 'fehler',
    traditions: GERMAN,
    from: ['distance'],
    to: 'close',
    hint: 'Показать удар в голову и ударить в открывшееся нижнее отверстие.',
    frames: [
      { me: inGuard('vomTag'), caption: 'Vom Tag', dur: 0.35, hold: 0.05 },
      { me: FE.showHigh, opp: FE.oppCoverHigh, caption: 'Показ удара в голову — противник закрывается…', dur: 0.32, hold: 0.05 },
      { me: FE.dropLow, caption: '…клинок уходит вниз…', dur: 0.26, hold: 0.05 },
      { me: FE.hitLow, hit: true, caption: '…удар в нижнее отверстие' }
    ]
  },
  {
    id: 'doppelfehler',
    label: 'Двойной финт',
    actor: 'me',
    technique: 'doppelfehler',
    traditions: GERMAN,
    from: ['distance'],
    to: 'close',
    hint: 'Показ справа, показ слева — удар туда, откуда он ушёл.',
    frames: [
      { me: FE.windRight, caption: 'Руки над головой', dur: 0.3, hold: 0 },
      { me: FE.showRight, opp: FE.oppCoverLeft, caption: 'Первый показ справа…', dur: 0.26, hold: 0.05 },
      { me: FE.windLeft, opp: FE.oppCoverRight, caption: '…второй показ слева…', dur: 0.28, hold: 0.05 },
      { me: FE.windRight, caption: '…клинок снова справа…', dur: 0.24, hold: 0 },
      { me: FE.hitRight, hit: true, caption: '…удар в открытую сторону' }
    ]
  },
  {
    id: 'fehlerTempo',
    label: 'Финт с остановкой',
    actor: 'me',
    technique: 'fehler-tempo',
    from: ['distance'],
    to: 'close',
    hint: 'Начать удар, задержать — противник откроется — довести тот же удар.',
    frames: [
      { me: inGuard('vomTag'), caption: 'Vom Tag', dur: 0.35, hold: 0.05 },
      { me: FE.showHigh, opp: FE.oppCoverHigh, caption: 'Удар начат и задержан…', dur: 0.32, hold: 0.4 },
      { opp: FE.oppWindUp, caption: '…противник открылся…', dur: 0.35, hold: 0.05 },
      { me: FE.hitHigh, hit: true, caption: '…тот же удар доведён' }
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
      { me: F.fendenteHit, opp: P.blockClose, bind: true, caption: 'Фенденте — противник подставляет клинок' }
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
      { me: inGuard('tuttaPorta', { leg: 'right', x: 0.35 }), caption: 'Клинок уходит вниз…', dur: 0.32, hold: 0.05 },
      { me: F.sottanoHit, hit: true, caption: '…соттано по рукам снизу' }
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
      { me: inGuard('donna', { leg: 'right', x: 0.35 }), caption: 'Меч поднимается…', dur: 0.3, hold: 0.05 },
      { me: F.villanoHit, hit: true, caption: '…фенденте в голову' }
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
    frames: [{ me: F.puntaHit, hit: true, caption: 'Пунта в грудь', dur: 0.32 }]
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
      { opp: F.oppThrust, caption: 'Противник колет…', dur: 0.4, hold: 0.05 },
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
      { opp: F.villanoWind, caption: 'Противник замахивается со всей силы…', dur: 0.45, hold: 0.05 },
      { me: F.villanoMeet, opp: F.villanoMid, bind: true, caption: '…шаг влево-вперёд, клинок встречен серединой…', dur: 0.32, hold: 0.1 },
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
      { me: F.incrosaPetto, hit: true, caption: '…шаг с линии и укол в грудь' }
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
    frames: [{ me: F.pomo, opp: F.oppPomoHit, caption: 'Шаг вплотную — удар навершием в лицо' }]
  },

  {
    id: 'puntaFalsa',
    label: 'Ложный укол',
    actor: 'me',
    technique: 'punta-falsa',
    traditions: FIORE,
    from: ['distance'],
    to: 'close',
    hint: 'Показать укол, дать его сбить и ударить с другой стороны.',
    frames: [
      { me: inGuard('breve'), caption: 'Posta Breve', dur: 0.35, hold: 0.1 },
      { me: FE.showThrust, opp: FE.oppBeat, bind: true, caption: 'Показ укола — противник сбивает остриё…', dur: 0.3, hold: 0.05 },
      { me: FE.turnOver, caption: '…клинок уходит на другую сторону…', dur: 0.3, hold: 0.05 },
      { me: FE.hitOtherSide, hit: true, caption: '…удар сверху' }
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
    frames: [{ me: inGuard('neutral', { x: -0.2 }), opp: oppIdle(), caption: 'Отход на дистанцию', dur: 0.5 }]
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

/** Собирает серию в одну сцену для проигрывания */
export function buildCombo(startGuard: string, stepIds: string[]): BuiltCombo {
  let me: Pose = inGuard(GUARD_POSE[startGuard] ?? 'vomTag')
  let opp: Pose = oppIdle()
  const frames: Frame[] = [{ me, opp, hold: 0.6, caption: 'Исходная позиция' }]
  const marks: ComboMark[] = []
  let state: ComboState = 'distance'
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
      me = f.me ?? me
      opp = f.opp ?? opp
      const last = k === step.frames.length - 1
      frames.push({
        me,
        opp,
        caption: f.caption,
        dur: f.dur ?? 0.45,
        hold: f.hold ?? (last ? 0.5 : 0.3),
        hit: f.hit ? 'me' : undefined,
        bind: f.bind
      })
    })
    state = step.to
  })

  return { scene: { distance: 2.3, poster: 0, frames }, marks, state, invalidAt }
}
