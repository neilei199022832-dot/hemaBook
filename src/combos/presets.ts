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
    summary: 'Противник давит — короткое лезвие за его клинок.',
    description:
      'Против сильной связки Лихтенауэр учит удвоению: не отходя, удар коротким лезвием за клинок противника в голову. Если верх закрыт — Mutieren вниз.',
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
      'Рингек описывает, как поперечным ударом поразить все четыре зоны за один подход. Противник закрывается от Zwerchhau справа — следующий идёт слева, а когда он закрывает верх, удар уходит вниз.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['zwerchR', 'zwerchL', 'unterhau'],
    sources: [ringeck('strike to the four openings in one entry using the crosswise cut')]
  },
  {
    id: 'krump',
    title: 'Krumphau → Durchwechseln',
    summary: 'Кривой удар на клинок, а когда противник отвечает — перевод острия.',
    description:
      '«Не кривись, бей коротко, переводи» — из пьес Krumphau. Если удар пришёлся на клинок и противник давит в ответ, остриё уходит под его клинок и колет с другой стороны.',
    startGuard: 'vom-tag',
    traditions: ['lichtenauer', 'meyer'],
    steps: ['krumphau', 'durchwechseln'],
    sources: [ringeck("Don't crook, cut short", 46)]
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
    summary: 'Скрестить серединой, провести по рукам и уколоть со шагом с линии.',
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
      'Фиоре учит ждать удар крестьянина в короткой стойке с левой ногой впереди. Шаг влево-вперёд, удар встречен серединой и скатывается к земле — противник открыт для удара в голову или укола в грудь.',
    startGuard: 'mezza-porta-di-ferro',
    traditions: ['fiore'],
    steps: ['villano', 'fendenteHit'],
    sources: [fioreWide('wait for the Peasant to attack first', 'Colpo di villano, Getty 26r-a')]
  },
  {
    id: 'f-rompere',
    title: 'Rompere de punta → фенденте',
    summary: 'Сломать укол ударом сверху и сразу рубить в голову.',
    description:
      'Против укола из длинной или короткой стойки: фенденте с шагом в сторону сбивает его остриё к земле, а следующий удар идёт в открытую голову.',
    startGuard: 'posta-di-donna',
    traditions: ['fiore'],
    steps: ['rompere', 'fendenteHit'],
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
