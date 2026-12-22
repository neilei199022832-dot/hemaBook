/**
 * Прогресс: пять ступеней, на каждой — свой набор тем и экзамен (вопросы и бой).
 * Порядок тем — от простых ударов и четырёх стоек к мастерским ударам, ответам и работе в связке.
 * Названия ступеней придуманы для учебника: это не исторические звания.
 */
export interface Rank {
  title: string
  /** Чему учит ступень */
  text: string
  /** Стойки и приёмы ступени */
  terms: string[]
  /** id противника на экзамене */
  opponent: string
}

export const RANKS: Rank[] = [
  {
    title: 'Ученик',
    text: 'Четыре основные стойки и простые атаки: сверху, снизу и укол.',
    terms: ['vom-tag', 'ochs', 'pflug', 'alber', 'oberhau', 'unterhau', 'stich'],
    opponent: 'martin'
  },
  {
    title: 'Подмастерье',
    text: 'Пять мастерских ударов и длинное остриё. Каждый из этих ударов отвечает на атаку или ломает стойку.',
    terms: ['zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau', 'langort'],
    opponent: 'oswald'
  },
  {
    title: 'Боец',
    text: 'Ответы на чужую атаку и обман: отвести, опередить, ударить вдогонку, увести клинок от его меча, показать ложный удар.',
    terms: ['versetzen', 'absetzen', 'nachreisen', 'ueberlaufen', 'durchwechseln', 'fehler'],
    opponent: 'agatha'
  },
  {
    title: 'Старший боец',
    text: 'Работа в связке, когда клинки встретились: почувствовать давление и выбрать продолжение.',
    terms: ['winden', 'haengen', 'duplieren', 'mutieren', 'zucken', 'abnehmen', 'durchlaufen', 'sprechfenster'],
    opponent: 'jost'
  },
  {
    title: 'Мастер',
    text: 'Дополнительные стойки, срезы, давление на руки и укол в открытую зону. На экзамене спросят и пройденное раньше.',
    terms: ['zornhut', 'schrankhut', 'nebenhut', 'wechsel', 'schnitt', 'abschneiden', 'hende-druecken', 'ansetzen'],
    opponent: 'meister'
  }
]

/** До первой ступени */
export const START_TITLE = 'Новичок'

/** Вопросов на экзамене и сколько из них нужно верно */
export const EXAM_QUESTIONS = 10
export const EXAM_PASS = 8
/** Схваток с экзаменатором: хватит победы в одной */
export const EXAM_BOUTS = 3
