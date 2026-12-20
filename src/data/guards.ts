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
  treatise: 'Псевдо-Петер фон Данциг (Cod. 44 A 8)',
  url: 'https://wiktenauer.com/wiki/Pseudo-Peter_von_Danzig'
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
      'Ochs закрывает верхние зоны и угрожает уколом сверху. В неё часто приходят после удара или при связке.',
      'Из Ochs не только колют: у Мейера пьесы из Ochs начинаются ударом гнева (Zornhau) или поперечным ударом (Zwerchhau) — руки уже у головы, и клинку остаётся только развернуться.'
    ],
    keyPoints: ['Остриё на линии лица противника', 'Кисти у головы, а не перед лицом'],
    mistakes: ['Опускать остриё — исчезает угроза, и стойка становится просто защитой'],
    techniques: ['stich', 'ansetzen', 'absetzen', 'zwerchhau', 'zornhau'],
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
    summary: 'Руки полностью вытянуты, остриё в лицо противнику. Через неё проходит удар.',
    description: [
      'Руки вытянуты вперёд, клинок продолжает линию рук и угрожает лицу. У Мейера Langort — середина удара: Zornhau начинается в Zornhut, проходит через Langort и заканчивается в Wechsel. Если удар остановить на противнике, вы оказываетесь в Langort.',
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
      'Меч лежит на плече или висит за спиной. Мейер описывает её как стойку для сильного удара гнева.',
      'Мейер пишет, что всё, что делают из Ochs, можно делать и из Zornhut, — меняется только то, что видит противник. Поэтому из неё идут и другие мастерские удары.'
    ],
    techniques: ['zornhau', 'oberhau', 'krumphau', 'zwerchhau', 'schielhau'],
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
    summary: 'Меч у правого бока, остриё к земле и отведено назад, навершие вверх.',
    description: [
      'Левая нога впереди, меч у правого бока, остриё опущено к земле, навершие смотрит вверх, короткое лезвие — к себе. Так описывает стойку Мейер; при поднятом навершии остриё само уходит назад.',
      'Современные разборы добавляют: клинок за ногой плохо виден, и противнику труднее оценить его длину.',
      'Отсюда идёт удар снизу. У Мейера это обратный ход Zornhau: прямой кончается в Wechsel, обратный идёт из Nebenhut через Langort в Einhorn.'
    ],
    techniques: ['unterhau', 'mittelhau'],
    brokenBy: [],
    sources: [meyer]
  },
  {
    id: 'wechsel',
    name: { original: 'Wechsel', ru: 'Смена' },
    tradition: ['meyer'],
    height: 'low',
    primary: false,
    summary: 'Меч опущен сбоку перед собой, остриё у земли. Здесь заканчивается удар сверху.',
    description: [
      'Правая нога впереди, руки вытянуты, остриё опущено к земле сбоку, короткое лезвие смотрит на противника. Стойка бывает справа и слева; здесь показана правая.',
      'Мейер пишет, что сюда приходит удар сверху: Zornhau с правого плеча идёт из Zornhut через Langort в Wechsel, то есть в левый. Отсюда удобно менять сторону и бить снизу вверх.',
      'От Nebenhut её отличают нога впереди и направление клинка: в Nebenhut остриё отведено назад, в Wechsel — сбоку перед собой.'
    ],
    techniques: ['unterhau', 'mittelhau'],
    brokenBy: [],
    sources: [meyer]
  }
]

/** Точные ссылки на разделы трактатов — из sources.ts */
export const guards: Guard[] = [...raw, ...fioreGuards].map(withSources).map(withGrips).map(withBiomech)
