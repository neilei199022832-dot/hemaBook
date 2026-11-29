import { withSources } from './sources'
import { withGrips } from './grips'
import { fioreGuards } from './fiore'
import { withBiomech } from './biomech'
import type { Guard } from '@/models/hema'

const ringeck = {
  treatise: 'Sigmund ain Ringeck (MS Dresd. C 487)',
  url: 'https://wiktenauer.com/wiki/Sigmund_ain_Ringeck'
}
const danzig = {
  treatise: 'Peter von Danzig (Cod. 44 A 8)',
  url: 'https://wiktenauer.com/wiki/Peter_von_Danzig_zum_Ingolstadt'
}
const meyer = {
  treatise: 'Joachim Meyer, Gründtliche Beschreibung, 1570',
  url: 'https://wiktenauer.com/wiki/Gr%C3%BCndtliche_Beschreibung_der_Kunst_des_Fechtens_(Joachim_Meyer)'
}

/**
 * Стойки (Leger / Huten).
 * Основные четыре — по Лихтенауэру, дополнительные — в основном по Мейеру.
 */
const raw: Guard[] = [
  // ── Четыре основные стойки ─────────────────────────────────────────
  {
    id: 'vom-tag',
    name: { original: 'Vom Tag', ru: 'С крыши', aliases: ['Oberhut', 'Dach'] },
    tradition: ['lichtenauer', 'meyer'],
    height: 'high',
    primary: true,
    summary: 'Меч поднят над головой или у плеча. Главная стойка для ударов сверху.',
    description: [
      'Меч держат над головой, остриё направлено вверх и немного назад, либо у правого плеча. Обе формы описаны в комментариях к Лихтенауэру.',
      'Из Vom Tag выполняются все пять мастерских ударов. Стойка угрожает сильным ударом сверху и быстро переходит в любой из них.'
    ],
    keyPoints: [
      'Кисти выше или на уровне головы, локти не разведены широко',
      'Вес распределён, левая нога впереди при положении меча справа',
      'Стойка — это готовность ударить, а не укрытие'
    ],
    mistakes: ['Заводить меч далеко за голову — удар становится долгим и читаемым'],
    techniques: ['oberhau', 'zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau'],
    brokenBy: ['zwerchhau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'ochs',
    name: { original: 'Ochs', ru: 'Бык' },
    tradition: ['lichtenauer', 'meyer'],
    height: 'high',
    primary: true,
    summary: 'Рукоять у виска, остриё направлено в лицо противнику. Верхняя угроза уколом.',
    description: [
      'Рукоять поднята на уровень головы сбоку, клинок горизонтален, остриё смотрит в лицо противника — как рог быка. Выполняется справа и слева.',
      'Ochs закрывает верхние отверстия и угрожает уколом сверху. В неё часто приходят после удара или при связке.'
    ],
    keyPoints: ['Остриё на линии лица противника', 'Кисти у головы, а не перед лицом'],
    mistakes: ['Опускать остриё — исчезает угроза, и стойка становится просто защитой'],
    techniques: ['stich', 'ansetzen', 'absetzen'],
    brokenBy: ['krumphau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'pflug',
    name: { original: 'Pflug', ru: 'Плуг' },
    tradition: ['lichtenauer', 'meyer'],
    height: 'middle',
    primary: true,
    summary: 'Рукоять у бедра, остриё направлено в грудь или лицо. Угроза уколом снизу.',
    description: [
      'Рукоять у переднего бедра, остриё поднято к груди или лицу противника. Выполняется справа и слева.',
      'Pflug держит противника на дистанции угрозой укола и удобна для Absetzen — отведения с одновременным уколом.'
    ],
    keyPoints: ['Остриё всегда направлено на противника', 'Кисти близко к телу, но не прижаты'],
    techniques: ['stich', 'ansetzen', 'absetzen'],
    brokenBy: ['schielhau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'alber',
    name: { original: 'Alber', ru: 'Дурак' },
    tradition: ['lichtenauer', 'meyer'],
    height: 'low',
    primary: true,
    summary: 'Остриё опущено к земле перед собой. Стойка-приманка: открывает верх и ждёт атаки.',
    description: [
      'Меч опущен перед собой, остриё у земли. Верх открыт намеренно — стойка провоцирует противника атаковать.',
      'Из Alber отвечают ударом снизу или поднятием меча навстречу (Krone) и переходом в контратаку.'
    ],
    keyPoints: ['Открытость — приманка, реакция должна быть готова заранее'],
    mistakes: ['Стоять в Alber пассивно и не ждать атаку осознанно'],
    techniques: ['unterhau', 'versetzen'],
    brokenBy: ['scheitelhau'],
    sources: [ringeck, danzig, meyer]
  },

  // ── Дополнительные стойки ──────────────────────────────────────────
  {
    id: 'langort',
    name: { original: 'Langort', ru: 'Длинное остриё' },
    tradition: ['lichtenauer', 'meyer'],
    height: 'middle',
    primary: false,
    summary: 'Руки полностью вытянуты, остриё в лицо противнику. Положение в конце удара.',
    description: [
      'Руки вытянуты вперёд, клинок продолжает линию рук и угрожает лицу. Многие удары заканчиваются в Langort.',
      'Держит противника на максимальной дистанции, но сильное давление на клинок может её продавить.'
    ],
    techniques: ['stich'],
    brokenBy: ['schielhau'],
    sources: [ringeck, meyer]
  },
  {
    id: 'zornhut',
    name: { original: 'Zornhut', ru: 'Стойка гнева' },
    tradition: ['meyer'],
    height: 'high',
    primary: false,
    summary: 'Меч заведён за плечо, клинок висит за спиной. Готовность к мощному удару сверху.',
    description: [
      'Меч лежит на плече или висит за спиной. Мейер описывает её как стойку для сильного удара гнева.'
    ],
    techniques: ['zornhau', 'oberhau'],
    brokenBy: [],
    sources: [meyer]
  },
  {
    id: 'schrankhut',
    name: { original: 'Schrankhut', ru: 'Барьер' },
    tradition: ['meyer'],
    height: 'low',
    primary: false,
    summary: 'Клинок опущен по диагонали перед собой, остриё у земли, руки скрещены.',
    description: [
      'Меч стоит по диагонали перед телом, остриё у земли с противоположной стороны. Образует барьер, из которого удобно встречать удары снизу.'
    ],
    techniques: ['unterhau', 'versetzen'],
    brokenBy: [],
    sources: [meyer]
  },
  {
    id: 'nebenhut',
    name: { original: 'Nebenhut', ru: 'Боковая стойка' },
    tradition: ['lichtenauer', 'meyer'],
    height: 'low',
    primary: false,
    summary: 'Меч сбоку и сзади, остриё направлено назад к земле. Скрывает длину клинка.',
    description: [
      'Меч опущен сбоку у задней ноги, остриё смотрит назад и вниз. Противник плохо видит клинок и не может оценить дистанцию.'
    ],
    techniques: ['unterhau', 'mittelhau'],
    brokenBy: [],
    sources: [danzig, meyer]
  },
  {
    id: 'wechsel',
    name: { original: 'Wechsel', ru: 'Смена' },
    tradition: ['meyer'],
    height: 'low',
    primary: false,
    summary: 'Меч опущен у бедра остриём назад к земле. Подготовка к удару снизу.',
    description: [
      'Похожа на Nebenhut, но клинок ближе к средней линии. Из неё удобно менять сторону и бить снизу вверх.'
    ],
    techniques: ['unterhau', 'mittelhau'],
    brokenBy: [],
    sources: [meyer]
  }
]

/** Точные ссылки на разделы трактатов — из sources.ts */
/** Учебная средняя стойка: в ней противник стоит в большинстве иллюстраций */
const neutral: Guard = {
  id: 'neutral',
  name: { original: 'Средняя стойка', ru: 'Нейтральная учебная позиция' },
  tradition: ['lichtenauer', 'meyer', 'fiore'],
  height: 'middle',
  primary: false,
  summary: 'Руки перед животом, остриё на горло или лицо. В ней стоит противник в большинстве иллюстраций учебника.',
  description: [
    'Отдельного названия в трактатах у этого положения нет. Это нейтральная учебная позиция: меч перед корпусом, рукоять на уровне пояса, остриё направлено в горло или лицо противника. По форме она лежит между Pflug и Alber.',
    'Похожую среднюю стойку используют во многих современных школах как исходную: из неё одинаково близко до укола, защиты сверху и снизу. В иллюстрациях учебника противник стоит в ней, пока вы не выберете для него другую стойку.'
  ],
  keyPoints: ['Остриё на линии противника', 'Руки свободны, локти опущены', 'Вес поровну на обеих ногах'],
  mistakes: ['Опускать остриё к земле: исчезает угроза, это уже Alber'],
  techniques: ['stich', 'versetzen', 'absetzen'],
  brokenBy: [],
  sources: []
}

export const guards: Guard[] = [...raw, neutral, ...fioreGuards].map(withSources).map(withGrips).map(withBiomech)
