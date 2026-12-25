import type { SourceRef, Tradition } from '../models/hema'
import { fiore, fioreNarrow, fioreWide, meyer, ringeck } from '../data/sources'

export interface ComboPreset {
  id: string
  title: string
  /** Одной фразой — в чём идея */
  summary: string
  description: string
  startGuard: string
  steps: string[]
  sources: SourceRef[]
  /** Школа; пустой список — современная техника для всех */
  traditions: Tradition[]
}

/** Известные серии из немецкой традиции и одна современная (мельница) */
export const PRESETS: ComboPreset[] = [
  {
    id: 'zornort',
    title: 'Zornhau → Zornort',
    summary: 'Удар гнева навстречу и сразу остриё в лицо.',
    description:
      'Первая и самая известная пьеса Лихтенауэра. Противник бьёт сверху — Zornhau сбивает его клинок, а если он мягок в связке, остриё просто идёт вперёд в лицо.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zornhau', 'zornort'],
    sources: [ringeck('This is the wrath-cut with its plays', 27)]
  },
  {
    id: 'abnehmen',
    title: 'Zornhau → Abnehmen',
    summary: 'Против жёсткой связки — снять клинок и рубить с другой стороны.',
    description:
      'Продолжение той же пьесы: противник после Zornhau жёстко давит, остриё не пройти. Клинок снимается вверх и бьёт в голову с другой стороны.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zornhau', 'oppPress', 'abnehmen'],
    sources: [ringeck('Then take off above without concern', 28)]
  },
  {
    id: 'winden',
    title: 'Zornhau → Winden → укол',
    summary: 'Связка, навивание в Ochs и укол сверху.',
    description:
      'Если остриё сразу не проходит, рукоять поднимается и клинок навивается в связке, не теряя контакта. Остриё оказывается сверху и колет в лицо.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zornhau', 'winden', 'windStich'],
    sources: [ringeck('How one shall properly find cuts and thrusts in all windings', 33)]
  },
  {
    id: 'duplieren',
    title: 'Жёсткая связка → Duplieren',
    summary: 'Противник давит — удар за его клинок, не отходя от него.',
    description:
      'Против сильной связки учат удвоению: навершие уходит под правую руку, и длинное лезвие на скрещённых руках бьёт за его клинком в голову. Если же он в связке мягок — Mutieren: остриё уходит поверх его клинка вниз.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zornhau', 'oppPress', 'duplieren'],
    sources: [ringeck('The doubling', 39), ringeck('Note the mutating', 39)]
  },
  {
    id: 'zwerch',
    title: 'Zwerchhau по зонам',
    summary: 'Поперечный удар справа, слева и вниз — пока противник не откроется.',
    description:
      'Рингек описывает, как поперечным ударом поразить все четыре зоны за один подход: то к голове, то к корпусу, с одной стороны на другую. Противник закрылся от Zwerchhau справа — следующий идёт слева, а за ним удар в нижнюю зону.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zwerchR', 'zwerchL', 'zwerchLow'],
    sources: [ringeck('strike to the four openings in one entry using the crosswise cut')]
  },
  {
    id: 'krump',
    title: 'Krumphau → Winden → укол',
    summary: 'Кривой удар по плоскости его клинка — и сразу навивание с уколом.',
    description:
      'Противник бьёт сверху — Krumphau с шагом вправо падает на плоскость его клинка. Как только клинки столкнулись, короткое лезвие навивается на его меч, и остриё идёт в лицо или в грудь.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['krumphau', 'winden', 'windStich'],
    sources: [ringeck('Hew crooked to the flats of', 44), ringeck('When it sparks above', 45)]
  },
  {
    id: 'vornach',
    title: 'Vorschlag — Nachschlag',
    summary: 'Первый удар заставляет закрыться, второй идёт в открывшееся место.',
    description:
      'Основа подхода Мейера: первый удар (Vorschlag) не обязан попасть — он вынуждает противника защититься. Пока он закрывает верх, второй удар (Nachschlag) идёт вниз.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['oberhau', 'unterhau'],
    sources: [meyer('indes')]
  },

  // ── Фиоре ──
  {
    id: 'f-incrosa',
    title: 'Incrosare → укол в грудь',
    summary: 'Скрестить серединой, провести по рукам и уколоть с шагом с линии.',
    description:
      'Второй мастер широкой игры: удар противника встречен серединой клинка. Сразу после скрещения клинок скользит по его рукам, шаг правой ногой уводит с линии, и укол идёт в грудь.',
    startGuard: 'tutta-porta-di-ferro',
    traditions: ['fiore'],
    steps: ['incrosa', 'incrosaPassa'],
    sources: [fioreWide('this time at the middle of the swords', 'Скрещение серединой, Getty 25v-a')]
  },
  {
    id: 'f-villano',
    title: 'Colpo di villano → фенденте',
    summary: 'Против размашистого удара: встретить, дать скатиться и ударить.',
    description:
      'Фиоре учит ждать удар крестьянина в узкой стойке с левой ногой впереди. Левая уходит с линии, правая проходит наискось, удар встречен серединой клинка и скатывается к земле — противник открыт для удара в голову или по рукам и для укола в грудь.',
    startGuard: 'tutta-porta-di-ferro',
    traditions: ['fiore'],
    steps: ['villano', 'fendenteHit'],
    sources: [fioreWide('wait for the Peasant to attack first', 'Colpo di villano, Getty 26r-a')]
  },
  {
    id: 'f-rompere',
    title: 'Rompere de punta → под бороду → фенденте',
    summary: 'Сбить укол к земле, ударить снизу под бороду и сразу вернуться сверху.',
    description:
      'Руки высоко, шаг с линии — фенденте поперёк укола сбивает его остриё к земле. Правой ногой Фиоре советует наступить на его меч, короткое лезвие бьёт снизу под бороду, а следом меч возвращается ударом сверху — в рукописи по рукам.',
    startGuard: 'posta-di-finestra',
    traditions: ['fiore'],
    steps: ['rompere', 'sottoBarba', 'fendenteHit'],
    sources: [fioreWide('you proceed with your hands high', 'Rompere de punta, Getty 26v-c')]
  },
  {
    id: 'f-dente',
    title: 'Dente di Zenghiaro: укол и фенденте',
    summary: 'Как бьёт кабан: укол снизу вверх и возврат ударом сверху.',
    description:
      'Фиоре описывает стойку клыка кабана так: она колет снизу вверх в лицо и возвращается ударом сверху в голову или по рукам.',
    startGuard: 'dente-di-zenghiaro',
    traditions: ['fiore'],
    steps: ['dentePunta', 'fendenteHit'],
    sources: [fiore('wild boar', 'Dente di Zenghiaro')]
  },
  {
    id: 'f-sottano',
    title: 'Фенденте → соттано',
    summary: 'Удар сверху заставляет закрыться, удар снизу идёт под защиту.',
    description:
      'Базовая связка ударов Фиоре: фенденте из Posta di Donna, противник поднимает клинок — и меч возвращается снизу по рукам по той же линии.',
    startGuard: 'posta-di-donna',
    traditions: ['fiore'],
    steps: ['fendente', 'sottano'],
    sources: [fiore('We are the downward blows', 'Fendenti'), fiore('We are the rising blows', 'Sottani')]
  },
  {
    id: 'f-pomo',
    title: 'Тесная игра: навершием в лицо',
    summary: 'Скрещение, противник давит — шаг вплотную и удар навершием.',
    description:
      'Если после скрещения противник давит и не даёт уколоть, игра становится тесной (zogho stretto). Шаг вплотную и удар навершием в лицо.',
    startGuard: 'tutta-porta-di-ferro',
    traditions: ['fiore'],
    steps: ['incrosa', 'oppPress', 'pomo'],
    sources: [fioreNarrow('pommel strike', 'Тесная игра: удары навершием')]
  },
  {
    id: 'mill',
    title: 'Мельница → укол',
    summary: 'Давить вращением и оборвать его уколом.',
    description:
      'Современное упражнение, не из трактатов: мельница держит противника на дистанции, а ценность её — в резком выходе. Противник ждёт очередную дугу, а приходит прямой укол.',
    startGuard: 'vom-tag',
    traditions: [],
    steps: ['muehle', 'muehleStich'],
    sources: []
  }
]
