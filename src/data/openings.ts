import type { SourceRef } from '@/models/hema'
import { meyer, ringeck } from './sources'

export type OpeningId = 'upper-right' | 'upper-left' | 'lower-right' | 'lower-left'

export interface Opening {
  id: OpeningId
  /** Сторона — с точки зрения противника */
  side: 'right' | 'left'
  level: 'upper' | 'lower'
  name: string
  /** Где это на экране: противник смотрит на вас, поэтому его правая сторона — слева от вас */
  where: string
  targets: string
  text: string
  attacks: string[]
  /** Что делать, если вы в связке */
  fromBind: { id: string; text: string }
  cover: { id: string; text: string }
  demo: string
}

export const OPENINGS: Opening[] = [
  {
    id: 'upper-right',
    side: 'right',
    level: 'upper',
    name: 'Правая верхняя',
    where: 'слева от вас',
    targets: 'голова, правое плечо, правая рука',
    text: 'Над поясом со стороны его правой руки. Сюда приходят удары с вашей левой стороны: второй Zwerchhau, удар вокруг из связки. Schielhau у Рингека тоже идёт сюда — в правое плечо.',
    attacks: ['zwerchhau', 'schielhau', 'abnehmen', 'zucken', 'doppelfehler'],
    fromBind: {
      id: 'abnehmen',
      text: 'Он отбил ваш удар справа и сильно давит — снимите клинок вверх и рубите в голову с другой стороны.'
    },
    cover: { id: 'ochs', text: 'Рукоять у головы справа, остриё на вас — верхняя зона закрыта.' },
    demo: 'abnehmen'
  },
  {
    id: 'upper-left',
    side: 'left',
    level: 'upper',
    name: 'Левая верхняя',
    where: 'справа от вас',
    targets: 'голова, левое плечо',
    text: 'Над поясом со стороны его левой руки. Самый естественный удар правши — косой удар сверху справа — приходит именно сюда.',
    attacks: ['zornhau', 'oberhau', 'zwerchhau', 'krumphau', 'duplieren', 'fendente'],
    fromBind: {
      id: 'winden',
      text: 'После удара гнева в связке: давит сильно — навивание и укол сверху в лицо; мягок — остриё сразу вперёд, тоже в лицо.'
    },
    cover: { id: 'ochs', text: 'Ochs слева прикрывает эту сторону так же, как правый Ochs — правую.' },
    demo: 'zornhau'
  },
  {
    id: 'lower-right',
    side: 'right',
    level: 'lower',
    name: 'Правая нижняя',
    where: 'слева от вас',
    targets: 'правый бок ниже пояса, бедро, руки снизу',
    text: 'Под поясом со стороны его правой руки. Сюда приходит удар после финта: показали Zwerchhau слева в голову — ударили справа вниз. Сюда же колют поверх его меча.',
    attacks: ['fehler', 'mutieren', 'unterhau', 'stich', 'sottano'],
    fromBind: {
      id: 'mutieren',
      text: 'Он отбил ваш удар справа, но держит меч мягко: навейте на него короткое лезвие, поднимите руки и колите поверх его клинка вниз. Это Mutieren.'
    },
    cover: { id: 'pflug', text: 'Рукоять у правого бедра, остриё на лицо — нижняя зона закрыта, удар снизу упрётся в клинок.' },
    demo: 'mutieren'
  },
  {
    id: 'lower-left',
    side: 'left',
    level: 'lower',
    name: 'Левая нижняя',
    where: 'справа от вас',
    targets: 'левый бок ниже пояса, бедро',
    text: 'Под поясом со стороны его левой руки. С неё псевдо-Данциг начинает серию Zwerchhau по четырём зонам: первый удар справа вниз, следующий — в голову с другой стороны.',
    attacks: ['zwerchhau', 'unterhau', 'mittelhau', 'stich', 'sottano', 'mezzano'],
    fromBind: {
      id: 'mutieren',
      text: 'Связка после вашего удара слева, и он снова мягок — тот же Mutieren в зеркале: клинок поверх его меча и укол вниз.'
    },
    cover: { id: 'pflug', text: 'Pflug слева — рукоять у левого бедра — закрывает эту сторону.' },
    demo: 'unterhau'
  }
]

/** Принципы работы по зонам */
export const OPENING_RULES: { title: string; text: string }[] = [
  {
    title: 'Делите противника на четыре части',
    text: 'Линия пояса делит его на верх и низ, вертикаль через голову — на правую и левую стороны. Целитесь не «в противника», а в одну из зон.'
  },
  {
    title: 'Вверху — Duplieren, внизу — Mutieren',
    text: 'Противник закрылся, и ударить прямо нельзя. Лихтенауэр «ломает» зоны двумя приёмами: Duplieren бьёт в верхние, если он держит меч сильно, Mutieren колет в нижние, если слабо.'
  },
  {
    title: 'Из одной зоны в другую',
    text: 'Мейер советует атаковать зоны одну за другой: пока противник закрывает одну, другая уже открыта.'
  }
]

export const OPENING_SOURCES: SourceRef[] = [
  ringeck('About the four openings', 36),
  ringeck('The doubling', 39),
  ringeck('Note the mutating', 39),
  meyer('openings')
]
