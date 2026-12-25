import type { GripId, GripUse, SourceRef } from '@/models/hema'
import { meyer, ringeck } from './sources'

export interface Grip {
  id: GripId
  name: { original: string; ru: string }
  /** Короткое название для метки */
  short: string
  summary: string
  description: string[]
  /** Когда применяется */
  usage: string
  keyPoints: string[]
  /** Хват из трактатов или современная интерпретация */
  basis: 'treatise' | 'modern'
  sources: SourceRef[]
}

const RINGECK_ARMOURED: SourceRef = {
  treatise: 'Sigmund ain Ringeck — бой в доспехах (Kampffechten)',
  folio: 'Short sword',
  url: 'https://wiktenauer.com/wiki/Sigmund_ain_Ringeck#Short_sword'
}
/** «Mortschleg» — удары перевёрнутым мечом; у Рингека отдельного раздела о них нет */
const LIGNITZER_MORDSCHLAG: SourceRef = {
  treatise: 'Andre Lignitzer — бой в доспехах коротким мечом',
  folio: '«Die Mortschleg»: удары, обе руки на клинке',
  url: 'https://wiktenauer.com/wiki/Andre_Lignitzer#Short_sword'
}

/** MS 3227a, л. 15r: обе руки между гардой и навершием */
const DOEBRINGER_GRIP: SourceRef = {
  treatise: 'Псевдо-Ганс Дёбрингер (MS 3227a)',
  folio: 'л. 15r: держать меч двумя руками между гардой и навершием',
  url: 'https://wiktenauer.com/wiki/Pseudo-Hans_D%C3%B6bringer#:~:text=grip%20it%20with%20both%20hands%20between%20the%20guard%20and%20the%20pommel'
}

export const GRIPS: Grip[] = [
  {
    id: 'normal',
    short: 'Обычный',
    name: { original: 'Обычный хват', ru: 'Две руки на рукояти' },
    summary: 'Правая рука у гарды, левая у навершия. Основной хват для ударов, уколов и защит.',
    description: [
      'Правая (ведущая) рука обхватывает рукоять сразу под гардой, левая — у навершия или на конце рукояти. Между руками остаётся промежуток: левая рука работает рычагом, правая направляет.',
      'Меч держат плотно, но без зажима: кисти должны свободно поворачиваться — от этого зависят скорость ударов и навивания.'
    ],
    usage: 'Почти все стойки, удары, уколы, защиты и работа в связке.',
    keyPoints: [
      'Хват «молотком»: пальцы вокруг рукояти, большой палец замыкает кольцо',
      'Руки не сжаты до белых костяшек — кисти свободны',
      'Левая рука толкает и тянет рукоять, как рычаг'
    ],
    basis: 'treatise',
    sources: [DOEBRINGER_GRIP]
  },
  {
    id: 'thumb',
    short: 'Палец на плоскости',
    name: { original: 'Daumen auf der Fläche', ru: 'Большой палец на плоскости' },
    summary: 'Большой палец правой руки лежит на плоскости клинка у гарды — для ударов коротким лезвием.',
    description: [
      'Правая рука смещается так, что большой палец ложится на плоскость клинка сразу над гардой. Палец подпирает клинок, и удар коротким лезвием получается жёстким и точным.',
      'Это распространённая современная интерпретация: трактаты описывают удары коротким лезвием, но положение пальца прямо оговаривают не везде.'
    ],
    usage: 'Удары коротким лезвием: Schielhau, Zwerchhau справа, Krumphau и Duplieren слева.',
    keyPoints: [
      'Палец на плоскости, а не на лезвии',
      'Переход в этот хват — поворотом кисти, без перехвата',
      'После удара палец возвращается в обычный хват'
    ],
    basis: 'modern',
    sources: [ringeck('such that your thumb comes under and strike', 49), meyer('counteractions')]
  },
  {
    id: 'pommel',
    short: 'За навершие',
    name: { original: 'Хват за навершие', ru: 'Левая рука на навершии' },
    summary: 'Левая рука обхватывает само навершие — меч длиннее на ладонь.',
    description: [
      'Левая рука переходит с рукояти на навершие. Расстояние между руками растёт, рычаг длиннее, а клинок дальше достаёт вперёд.',
      'Даёт выигрыш в дистанции при уколе и в Langort, но управлять мечом в связке так труднее.'
    ],
    usage: 'Дальние уколы, Langort, удары на полной длине.',
    keyPoints: ['Навершие лежит в ладони, пальцы вокруг', 'Использовать для досягаемости, а не постоянно'],
    basis: 'modern',
    sources: []
  },
  {
    id: 'onehand',
    short: 'Одной рукой',
    name: { original: 'Одноручный хват', ru: 'Одна рука на мече' },
    summary: 'Меч в одной руке, другая свободна — чтобы схватить противника, его руку или меч.',
    description: [
      'Обычно левая рука отпускает рукоять, а меч остаётся в правой. Освободившейся рукой захватывают руку противника, его клинок или корпус при переходе в борьбу.',
      'В Durchlaufen наоборот: левая держит меч за навершие над головой, клинок свисает за спину, а правая обхватывает корпус противника.',
      'Одной рукой меч управляется хуже, поэтому хват короткий: только на время захвата.'
    ],
    usage: 'Переход в борьбу: Durchlaufen, захваты у меча.',
    keyPoints: ['В захватах меч держит правая рука у гарды, в Durchlaufen — левая за навершие', 'Рука отпускает рукоять в момент захвата, а не заранее'],
    basis: 'treatise',
    sources: [ringeck('let go of your sword with your left hand')]
  },
  {
    id: 'halfsword',
    short: 'Полумеч',
    name: { original: 'Halbschwert', ru: 'Полумеч' },
    summary: 'Правая рука на рукояти, левая держит клинок посередине — точные уколы в щели доспеха.',
    description: [
      'Левая рука перехватывает клинок примерно посередине. Меч становится коротким копьём: так точно колют в сочленения доспеха и борются клинком.',
      'Основной хват боя в доспехах; в бою без доспехов встречается на ближней дистанции. Punta falsa у Фиоре тоже завершается полумечом, и сам он пишет, что в доспехах она лучше.'
    ],
    usage: 'Бой в доспехах (Kampffechten), ближняя дистанция.',
    keyPoints: ['Клинок держат в латной перчатке', 'Остриё направляют левой рукой, силу дают обе'],
    basis: 'treatise',
    sources: [RINGECK_ARMOURED]
  },
  {
    id: 'mordschlag',
    short: 'Mordschlag',
    name: { original: 'Mordschlag', ru: 'Удар перекрестием' },
    summary: 'Обе руки держат клинок, меч перевёрнут — удар гардой или навершием как молотом.',
    description: [
      'Меч переворачивают и держат обеими руками за клинок. Гарда и навершие становятся молотом: удар по шлему или по рукам оглушает противника в доспехах.',
      'Встречается в бою в доспехах; без защиты рук держать острый клинок так нельзя.'
    ],
    usage: 'Бой в доспехах.',
    keyPoints: ['Только в латных перчатках', 'Бьют гардой — она тяжелее и цепляет'],
    basis: 'treatise',
    sources: [LIGNITZER_MORDSCHLAG]
  }
]

export const getGrip = (id: GripId) => GRIPS.find((g) => g.id === id)!

/** Хваты по id термина. По умолчанию — обычный хват */
const GRIP_USAGE: Record<string, GripUse[]> = {
  langort: [{ id: 'normal' }, { id: 'pommel', note: 'для большей дистанции' }],
  stich: [{ id: 'normal' }, { id: 'pommel', note: 'для дальнего укола' }],
  ansetzen: [{ id: 'normal' }],
  scheitelhau: [{ id: 'normal' }, { id: 'pommel', note: 'удар на полной длине' }],
  schielhau: [{ id: 'thumb', note: 'удар коротким лезвием' }, { id: 'normal' }],
  zwerchhau: [{ id: 'thumb', note: 'справа, коротким лезвием' }, { id: 'normal', note: 'слева, длинным' }],
  krumphau: [{ id: 'normal', note: 'справа, руки скрещиваются' }, { id: 'thumb', note: 'слева, коротким лезвием' }],
  duplieren: [{ id: 'normal', note: 'справа, длинным лезвием' }, { id: 'thumb', note: 'слева, коротким' }],
  durchlaufen: [{ id: 'onehand', note: 'левая держит меч за навершие, правая обхватывает' }, { id: 'normal' }],
  muehle: [{ id: 'normal', note: 'кисти расслаблены' }],
  'punta-falsa': [{ id: 'normal', note: 'показ удара' }, { id: 'halfsword', note: 'укол' }]
}

export const withGrips = <T extends { id: string; grips?: GripUse[] }>(item: T): T => ({
  ...item,
  grips: GRIP_USAGE[item.id] ?? item.grips ?? [{ id: 'normal' }]
})
