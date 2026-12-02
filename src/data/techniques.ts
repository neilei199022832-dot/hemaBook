import { withSources } from './sources'
import { withGrips } from './grips'
import { fioreTechniques } from './fiore'
import { feintTechniques } from './feints'
import { footworkTechniques } from './footwork'
import { withBiomech } from './biomech'
import type { Technique } from '@/models/hema'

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
 * Техника длинного меча по немецкой традиции.
 * Связи counters / fromGuards используются для графа «что против чего».
 */
const raw: Technique[] = [
  // ── Базовые удары ──────────────────────────────────────────────────
  {
    id: 'oberhau',
    kind: 'strike',
    height: 'high',
    name: { original: 'Oberhau', ru: 'Удар сверху' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Любой удар сверху вниз: вертикально или по диагонали.',
    description: [
      'Общее название для ударов, идущих сверху. Наносится длинным лезвием, обычно из Vom Tag.',
      'Против простого Oberhau построена большая часть мастерских ударов.'
    ],
    fromGuards: ['vom-tag', 'zornhut'],
    toGuards: ['langort', 'alber'],
    counters: [],
    sources: [ringeck, meyer]
  },
  {
    id: 'mittelhau',
    kind: 'strike',
    height: 'middle',
    name: { original: 'Mittelhau', ru: 'Горизонтальный удар' },
    tradition: ['meyer'],
    summary: 'Горизонтальный удар на уровне корпуса или головы.',
    description: ['Удар идёт параллельно земле. Мейер выделяет его как отдельную линию ударов.'],
    fromGuards: ['nebenhut', 'wechsel'],
    counters: [],
    sources: [meyer]
  },
  {
    id: 'unterhau',
    kind: 'strike',
    height: 'low',
    name: { original: 'Unterhau', ru: 'Удар снизу' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Восходящий удар снизу по рукам или корпусу.',
    description: [
      'Удар снизу вверх, часто коротким или длинным лезвием по рукам противника. Выполняется из нижних стоек.'
    ],
    fromGuards: ['alber', 'nebenhut', 'wechsel', 'schrankhut'],
    counters: [],
    sources: [ringeck, meyer]
  },

  {
    id: 'muehle',
    kind: 'strike',
    height: 'middle',
    name: { original: 'Mühle', ru: 'Мельница', aliases: ['Moulinet', 'Młyniec'] },
    tradition: ['meyer'],
    summary: 'Непрерывные диагональные удары восьмёркой перед собой: меч не останавливается, и к бойцу трудно подойти.',
    description: [
      'Удар справа сверху по диагонали не останавливается: клинок уходит назад мимо левого бедра, поднимается над левым плечом и бьёт слева. Затем тот же путь с другой стороны. Остриё рисует перед бойцом лежащую восьмёрку.',
      'Вращение идёт от кистей и левой руки, которая работает рычагом: руки остаются перед грудью и лицом, вокруг них крутится клинок. На каждый удар можно делать шаг — тогда мельница движется на противника.',
      'Это не приём Лихтенауэра: название современное (мулине, польск. młyniec — «мельница»). Ближе всего к нему круговые удары у Мейера — «Роза» и удары с проводом клинка вокруг головы. Против опытного бойца мельница уязвима: укол по прямой короче любой дуги.'
    ],
    keyPoints: [
      'Хват плотный, но кисти свободны — вращение от кистей, не от плеч',
      'Удар заканчивается на уровне противника, а не у своих ног',
      'Шаг на каждый удар: справа — правой ногой, слева — левой',
      'Главное в бою — уметь выйти из вращения уколом или одиночным ударом'
    ],
    mistakes: [
      'Локти разлетаются, руки уходят за спину — движение становится медленным',
      'Клинок идёт плашмя: нет короткого чистого свиста на ударе',
      'Клинок на проходе назад цепляет ногу или затылок — держите руки выше',
      'Смотреть на меч, а не на противника'
    ],
    fromGuards: ['vom-tag'],
    counters: [],
    related: ['zornhau', 'durchwechseln', 'stich', 'nachreisen'],
    sources: []
  },

  // ── Пять мастерских ударов ─────────────────────────────────────────
  {
    id: 'zornhau',
    kind: 'masterStrike',
    height: 'high',
    name: { original: 'Zornhau', ru: 'Удар гнева' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Сильный диагональный удар сверху, который сбивает удар противника и сразу угрожает.',
    description: [
      'Простой мощный удар сверху по диагонали — «как бьёт разгневанный человек». Наносится навстречу удару противника и забирает центр.',
      'После связки фехтовальщик чувствует давление: если противник мягок — колет вперёд (Zornort), если твёрд — снимает клинок и бьёт с другой стороны.',
      'Рингек бьёт его с правого плеча; Мейер начинает им и пьесы из Ochs.'
    ],
    keyPoints: [
      'Бить в противника, а не в его меч',
      'В момент связки остриё должно угрожать лицу',
      'Дальше — Fühlen: мягко или жёстко противник в связке'
    ],
    fromGuards: ['vom-tag', 'zornhut', 'ochs'],
    toGuards: ['langort'],
    counters: ['oberhau'],
    related: ['winden', 'abnehmen', 'zucken', 'durchwechseln'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'krumphau',
    kind: 'masterStrike',
    height: 'high',
    name: { original: 'Krumphau', ru: 'Кривой удар' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Удар со скрещёнными руками и шагом в сторону по рукам или клинку противника.',
    description: [
      'Наносится с широким шагом в сторону, руки скрещиваются. Цель — руки противника или его клинок у острия.',
      'Ломает стойку Ochs и прерывает удары сверху, смещая фехтовальщика с линии атаки.'
    ],
    keyPoints: ['Шаг в сторону важнее, чем движение клинка', 'Целиться в руки, а не просто сбивать меч'],
    fromGuards: ['vom-tag', 'zornhut'],
    counters: ['ochs', 'oberhau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'zwerchhau',
    kind: 'masterStrike',
    height: 'high',
    name: { original: 'Zwerchhau', ru: 'Поперечный удар' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Горизонтальный удар с высоко поднятыми руками: клинок прикрывает голову при атаке.',
    description: [
      'Руки поднимаются выше головы, удар идёт горизонтально в голову. Справа бьют коротким лезвием (большой палец под клинком), слева — длинным.',
      'Удар сам прикрывает голову от атак сверху, поэтому он ломает Vom Tag и забирает всё, что приходит «с крыши». «Ломает Vom Tag» — это против чего он работает, а не откуда он начинается.',
      'Привязки к одной исходной стойке у Рингека нет: Zwerchhau бьют на подходе (Zufechten) навстречу удару сверху, из связки — на другую сторону головы, а также поочерёдно в четыре зоны, справа и слева.',
      'У Мейера Zwerchhau есть в пьесах из Vom Tag и из Ochs: из Ochs руки уже у головы, и нужно только развернуть клинок. Мейер добавляет, что всё, что делают из Ochs, можно делать и из Zornhut.'
    ],
    keyPoints: ['Рукоять выше головы', 'Удар идёт в голову, а не в меч', 'Справа — короткое лезвие, слева — длинное'],
    fromGuards: ['vom-tag', 'ochs', 'zornhut'],
    counters: ['vom-tag', 'oberhau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'schielhau',
    kind: 'masterStrike',
    height: 'high',
    name: { original: 'Schielhau', ru: 'Косой удар' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Удар коротким лезвием сверху, ломающий стойки с выставленным остриём.',
    description: [
      'Удар коротким лезвием сверху поверх клинка противника в плечо или голову. Клинок противника отводится, остриё уходит с линии.',
      'Ломает Pflug и Langort, а также помогает против противника, который держит меч далеко вперёд.',
      'По стиху Лихтенауэра Schielhau ломает и то, что «буйвол» бьёт или колет: удары сверху и уколы. Бьют его с правой стороны — из Vom Tag или с плеча.'
    ],
    fromGuards: ['vom-tag', 'zornhut'],
    counters: ['pflug', 'langort', 'oberhau', 'stich'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'scheitelhau',
    kind: 'masterStrike',
    height: 'high',
    name: { original: 'Scheitelhau', ru: 'Темечный удар' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Вертикальный удар в голову на полной длине клинка.',
    description: [
      'Прямой удар сверху на максимальной дистанции. Используется против Alber: противник в нижней стойке не успевает достать до рук.'
    ],
    fromGuards: ['vom-tag'],
    toGuards: ['langort'],
    counters: ['alber'],
    sources: [ringeck, danzig, meyer]
  },

  // ── Уколы ──────────────────────────────────────────────────────────
  {
    id: 'stich',
    kind: 'thrust',
    name: { original: 'Stich', ru: 'Укол' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Укол остриём из Ochs, Pflug или Langort.',
    description: [
      'Прямой укол. Верхний — из Ochs, нижний — из Pflug. Самое быстрое действие длинного меча. Укол рождается и из связки: после Zornhau остриё идёт в лицо (Zornort).',
      'Укол опасен для любой стойки, где остриё не на линии: Vom Tag, Zornhut, мельница. Чтобы закрыться, такому бойцу нужно сначала опустить или повернуть меч, а укол короче любого замаха. Vom Tag при этом не беззащитна: из неё укол сбивают ударом сверху (Zornhau) и сразу угрожают остриём.',
      'Против стоек с остриём на линии (Ochs, Pflug, Langort) простой укол рискован: его отводят с одновременным уколом (Absetzen).'
    ],
    fromGuards: ['ochs', 'pflug', 'langort'],
    counters: ['vom-tag', 'zornhut', 'muehle'],
    sources: [ringeck, meyer]
  },
  {
    id: 'ansetzen',
    kind: 'thrust',
    name: { original: 'Ansetzen', ru: 'Приставление' },
    tradition: ['lichtenauer'],
    summary: 'Укол в открытую зону в момент, когда противник готовит атаку.',
    description: [
      'Одно из четырёх «приставлений» (Vier Ansetzen): укол в одну из зон, пока противник открыт во время подготовки или замаха.'
    ],
    fromGuards: ['ochs', 'pflug'],
    counters: ['oberhau', 'zornhut'],
    sources: [ringeck, danzig]
  },

  // ── Срезы ──────────────────────────────────────────────────────────
  {
    id: 'schnitt',
    kind: 'cut',
    name: { original: 'Schnitt', ru: 'Срез', aliases: ['Vier Schnitte'] },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Режущее действие лезвием, приставленным к рукам или телу: два сверху и два снизу.',
    description: [
      'Лезвие кладут на руки или корпус противника и режут, давя или протягивая клинок. Работает на ближней дистанции.'
    ],
    fromGuards: [],
    counters: [],
    related: ['abschneiden', 'hende-druecken'],
    sources: [ringeck, meyer]
  },
  {
    id: 'abschneiden',
    kind: 'cut',
    name: { original: 'Abschneiden', ru: 'Срезание' },
    tradition: ['lichtenauer'],
    summary: 'Срез по рукам противника, когда тот поднимает их для удара или пытается пройти в борьбу.',
    description: ['Короткое действие, которое прерывает атаку противника режущим лезвием по рукам.'],
    fromGuards: [],
    counters: ['durchlaufen'],
    sources: [ringeck, danzig]
  },
  {
    id: 'hende-druecken',
    kind: 'cut',
    name: { original: 'Hende drücken', ru: 'Давление на руки' },
    tradition: ['lichtenauer'],
    summary: 'Срез с давлением на руки противника, переводящий в выгодную позицию.',
    description: ['После среза по рукам клинок давит на них, лишая противника возможности ударить.'],
    fromGuards: [],
    counters: [],
    sources: [ringeck]
  },

  // ── Защиты ─────────────────────────────────────────────────────────
  {
    id: 'versetzen',
    kind: 'defense',
    name: { original: 'Versetzen', ru: 'Отражение' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Защита, которая сама является ударом: в немецкой школе это мастерские удары.',
    description: [
      'Лихтенауэр учит не просто подставлять клинок. Каждая защита — удар, который одновременно закрывает линию и угрожает противнику.',
      'Четыре защиты (Vier Versetzen) ломают четыре основные стойки. Это мастерские удары, поэтому их бьют сверху — из Vom Tag или с плеча.',
      'У Мейера «Versetzen» — любая защита клинком, и он закрывается в том числе из нижних стоек (Alber, Schrankhut), поднимая меч навстречу удару.'
    ],
    fromGuards: ['vom-tag', 'zornhut', 'alber', 'schrankhut'],
    counters: ['oberhau', 'mittelhau', 'unterhau', 'stich'],
    related: ['zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau'],
    sources: [ringeck, danzig]
  },
  {
    id: 'absetzen',
    kind: 'defense',
    name: { original: 'Absetzen', ru: 'Отведение' },
    tradition: ['lichtenauer'],
    summary: 'Отвести удар или укол противника и одновременно уколоть.',
    description: [
      'Из Ochs или Pflug навстречу атаке клинок отводит оружие противника в сторону, а остриё продолжает идти в цель.'
    ],
    fromGuards: ['ochs', 'pflug'],
    toGuards: ['ochs', 'langort'],
    counters: ['stich', 'oberhau', 'unterhau'],
    sources: [ringeck, danzig]
  },
  {
    id: 'nachreisen',
    kind: 'defense',
    name: { original: 'Nachreisen', ru: 'Преследование' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Атака вдогонку: удар в открытие, пока противник заносит меч или промахнулся.',
    description: [
      'Пока противник делает замах или ушёл мечом в сторону после промаха, фехтовальщик «следует» за ним и бьёт в открывшуюся цель.'
    ],
    fromGuards: [],
    counters: ['oberhau', 'unterhau', 'muehle'],
    sources: [ringeck, meyer]
  },
  {
    id: 'ueberlaufen',
    kind: 'defense',
    name: { original: 'Überlaufen', ru: 'Перебегание' },
    tradition: ['lichtenauer'],
    summary: 'Против атаки снизу — удар сверху на большей длине, который приходит первым.',
    description: [
      'Если противник атакует нижние цели, верхний удар на полной длине достаёт его голову раньше, чем нижний удар доходит до цели.'
    ],
    fromGuards: ['vom-tag'],
    counters: ['unterhau'],
    sources: [ringeck, danzig]
  },

  // ── Работа в связке ────────────────────────────────────────────────
  {
    id: 'winden',
    kind: 'bind',
    name: { original: 'Winden', ru: 'Навивание' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Поворот клинка в связке, чтобы занять сильное положение и направить остриё в цель.',
    description: [
      'В связке фехтовальщик поворачивает меч на клинке противника, оставаясь в контакте, и уводит остриё в открытие. Всего восемь навиваний — по четыре с каждой стороны.'
    ],
    fromGuards: [],
    toGuards: ['ochs'],
    counters: [],
    related: ['haengen', 'zornhau'],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'haengen',
    kind: 'bind',
    name: { original: 'Hängen', ru: 'Висящие' },
    tradition: ['lichtenauer'],
    summary: 'Положения в связке, где остриё «свисает» к противнику сверху или снизу.',
    description: ['Четыре висящих положения — два сверху и два снизу. Из них выполняются навивания.'],
    fromGuards: [],
    counters: [],
    related: ['winden'],
    sources: [ringeck]
  },
  {
    id: 'durchwechseln',
    kind: 'bind',
    name: { original: 'Durchwechseln', ru: 'Перевод' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Увести остриё под клинком противника и уколоть с другой стороны.',
    description: [
      'Применяется против противника, который бьёт в меч, а не в тело, или связывает слабо. Остриё уходит под его клинком на другую сторону.'
    ],
    fromGuards: [],
    counters: [],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'zucken',
    kind: 'bind',
    name: { original: 'Zucken', ru: 'Рывок' },
    tradition: ['lichtenauer', 'meyer'],
    summary: 'Против сильного давления в связке: отдёрнуть меч и ударить с другой стороны.',
    description: [
      'Когда противник сильно давит в связке, клинок резко снимается назад и бьёт с другой стороны, используя его давление.'
    ],
    fromGuards: [],
    counters: [],
    sources: [ringeck, danzig, meyer]
  },
  {
    id: 'abnehmen',
    kind: 'bind',
    name: { original: 'Abnehmen', ru: 'Снятие' },
    tradition: ['lichtenauer'],
    summary: 'Снять клинок со связки и ударить с другой стороны, когда противник сильно давит.',
    description: ['Близко к Zucken: клинок снимается с клинка противника и наносит удар в противоположную зону.'],
    fromGuards: [],
    counters: [],
    sources: [ringeck]
  },
  {
    id: 'duplieren',
    kind: 'bind',
    name: { original: 'Duplieren', ru: 'Удвоение' },
    tradition: ['lichtenauer'],
    summary: 'Против сильной связки: второй удар между клинком противника и его головой.',
    description: [
      'Из связки, не отходя, коротким лезвием наносится удар за клинок противника в голову.'
    ],
    fromGuards: [],
    counters: [],
    related: ['mutieren'],
    sources: [ringeck, danzig]
  },
  {
    id: 'mutieren',
    kind: 'bind',
    name: { original: 'Mutieren', ru: 'Изменение' },
    tradition: ['lichtenauer'],
    summary: 'Против сильной связки: навить клинок и уколоть в нижнюю зону поверх меча противника.',
    description: ['Из верхней связки меч поворачивается и остриё уходит вниз — в нижнюю зону.'],
    fromGuards: [],
    counters: [],
    related: ['duplieren'],
    sources: [ringeck, danzig]
  },
  {
    id: 'sprechfenster',
    kind: 'bind',
    name: { original: 'Sprechfenster', ru: 'Окно для разговора' },
    tradition: ['lichtenauer'],
    summary: 'Выжидание в связке с вытянутыми руками, чтобы почувствовать намерение противника.',
    description: [
      'После связки руки остаются вытянутыми, остриё угрожает. Фехтовальщик чувствует, что делает противник, и отвечает на его действие.'
    ],
    fromGuards: ['langort'],
    counters: [],
    sources: [ringeck, danzig]
  },

  // ── Борьба у меча ─────────────────────────────────────────────────
  {
    id: 'durchlaufen',
    kind: 'wrestling',
    name: { original: 'Durchlaufen', ru: 'Пробегание' },
    tradition: ['lichtenauer'],
    summary: 'Пройти под поднятыми руками противника и перейти в борьбу.',
    description: [
      'Если противник высоко поднимает руки и давит, фехтовальщик проходит под его руками и переходит в борьбу или бросок.'
    ],
    fromGuards: [],
    counters: [],
    sources: [ringeck, danzig]
  }
]

/** Точные ссылки на разделы трактатов — из sources.ts */
export const techniques: Technique[] = [...raw, ...feintTechniques, ...footworkTechniques, ...fioreTechniques].map(withSources).map(withGrips).map(withBiomech)
