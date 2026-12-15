import type { Guard, Technique } from '@/models/hema'

const fioreBase = {
  treatise: "Fiore de'i Liberi, Fior di Battaglia (Getty MS Ludwig XV 13)",
  url: "https://wiktenauer.com/wiki/Fiore_de%27i_Liberi/Sword_in_Two_Hands"
}

/**
 * Итальянская школа Фиоре де'и Либери (около 1400 г.): двенадцать стоек (poste) меча в двух руках,
 * удары и игры широкая (zogho largo) и тесная (zogho stretto).
 * Точные ссылки на места трактата — в sources.ts.
 */
export const fioreGuards: Guard[] = [
  {
    id: 'posta-di-donna',
    name: { original: 'Posta di Donna', ru: 'Стойка дамы', aliases: ['Posta di Donna la Destra'] },
    tradition: ['fiore'],
    height: 'high',
    primary: false,
    summary: 'Меч на правом плече, остриё назад. Отсюда идут все семь ударов.',
    description: [
      'Меч лежит на правом плече, остриё смотрит назад и вверх, левая нога впереди. Фиоре пишет, что из этой стойки можно нанести все семь ударов меча.',
      'Сильная атакующая стойка: удар из неё самый мощный, а шаг вперёд правой ногой добавляет ему дистанции. По смыслу близка к Vom Tag немецкой школы.'
    ],
    keyPoints: ['Плечи развёрнуты, меч на плече, а не за спиной', 'Удар начинается с шага, а не с замаха руками'],
    mistakes: ['Опускать меч за спину — удар становится длинным и читаемым'],
    techniques: ['fendente', 'sottano', 'mezzano', 'punta', 'scambiar-di-punta', 'rompere-di-punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Наоборот: он пишет, что сама она ломает другие стойки сильными ударами.',
    sources: [fioreBase]
  },
  {
    id: 'posta-di-donna-sinistra',
    name: { original: 'Posta di Donna la Sinestra', ru: 'Стойка дамы слева' },
    tradition: ['fiore'],
    height: 'high',
    primary: false,
    summary: 'Зеркальная стойка дамы: меч на левом плече. Быстро закрывается и бьёт.',
    description: [
      'Меч на левом плече, правая нога впереди. По Фиоре, она всегда готова к защите и к удару.',
      'Из неё идут удары слева (роверсо) и защиты от ударов в правую сторону.'
    ],
    keyPoints: ['Руки перед левым плечом, локти не задираются'],
    techniques: ['fendente', 'mezzano', 'rompere-di-punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Уколом её взять трудно: по его словам, она легко сбивает укол к земле.',
    sources: [fioreBase]
  },
  {
    id: 'posta-di-finestra',
    name: { original: 'Posta di Finestra', ru: 'Стойка окна' },
    tradition: ['fiore'],
    height: 'high',
    primary: false,
    summary: 'Рукоять у правого виска, остриё в лицо. Быстрая, ловкая и обманчивая.',
    description: [
      'Рукоять поднята к правому виску, клинок направлен на противника. Фиоре называет её быстрой, ловкой и обманчивой.',
      'Из «окна» легко колоть и легко перейти в другие стойки. Похожа на Ochs немецкой школы.'
    ],
    keyPoints: ['Остриё на лице противника', 'Кисти у головы, а не перед лицом'],
    techniques: ['punta', 'scambiar-di-punta', 'rompere-di-punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Он пишет, что она спорит со всеми стойками, верхними и нижними, и часто меняется, чтобы обмануть.',
    sources: [fioreBase]
  },
  {
    id: 'posta-longa',
    name: { original: 'Posta Longa', ru: 'Длинная стойка' },
    tradition: ['fiore'],
    height: 'middle',
    primary: false,
    summary: 'Руки и остриё вытянуты вперёд. Стойка обмана и проверки противника.',
    description: [
      'Руки вытянуты, остриё направлено в лицо. Фиоре пишет, что она полна обмана: остриё нащупывает противника и уходит от его клинка.',
      'Через неё проходят почти все удары и уколы, и в ней же они заканчиваются.'
    ],
    keyPoints: ['Плечи расслаблены, руки не «заперты»'],
    techniques: ['punta'],
    brokenBy: ['rompere-di-punta'],
    sources: [fioreBase]
  },
  {
    id: 'tutta-porta-di-ferro',
    name: { original: 'Tutta Porta di Ferro', ru: 'Полные железные ворота' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Рукоять у правого бедра, остриё к земле. Очень крепкая защитная стойка.',
    description: [
      'Меч опущен вправо, остриё смотрит к земле перед левой ногой. Фиоре называет эту стойку очень крепкой: из неё отбивают любой удар и укол.',
      'Из «ворот» хорошо встречать удар серединой клинка (incrosare), выполнять обмен уколами и бить снизу.'
    ],
    keyPoints: ['Остриё прикрывает линию', 'Защита идёт вверх вместе с шагом'],
    techniques: ['sottano', 'scambiar-di-punta', 'rompere-di-punta', 'incrosare'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. По его словам, она закрывается от всех ударов и сбивает уколы к земле.',
    sources: [fioreBase]
  },
  {
    id: 'mezza-porta-di-ferro',
    name: { original: 'Mezza Porta di Ferro', ru: 'Средние железные ворота' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Руки внизу по центру, остриё к земле. Крепкая стойка посередине.',
    description: [
      'Руки внизу посередине, остриё опущено перед собой. Фиоре называет её «половиной ворот», потому что она стоит посередине.',
      'Из неё колют снизу и закрываются от ударов с обеих сторон. Близка к Alber немецкой школы.'
    ],
    keyPoints: ['Остриё на линии, чтобы защита шла кратчайшим путём'],
    techniques: ['punta', 'colpo-di-villano', 'sottano', 'fendente'],
    brokenBy: [],
    brokenNote:
      'Приёма Фиоре не называет, но говорит об условии: сломать её трудно, без опасности и без сближения до тесной игры не выйдет.',
    sources: [fioreBase]
  },
  {
    id: 'dente-di-zenghiaro',
    name: { original: 'Dente di Zenghiaro', ru: 'Клык кабана' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Руки у левого бедра. Бьёт как кабан: уколом снизу вверх и обратно сверху.',
    description: [
      'Меч опущен влево, руки у бедра, остриё вперёд и вниз. В эту стойку приходит фенденте с правого плеча.',
      'Фиоре пишет, что она бьёт так, как бьёт кабан: уколом снизу вверх в лицо, после чего возвращается ударом сверху в голову или по рукам.'
    ],
    keyPoints: ['Укол идёт вверх с шагом', 'После укола меч сразу поднимается для удара'],
    techniques: ['punta', 'fendente'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Он отмечает, что от тесной игры она защищается хорошо.',
    sources: [fioreBase]
  },
  {
    id: 'posta-breve',
    name: { original: 'Posta Breve', ru: 'Короткая стойка' },
    tradition: ['fiore'],
    height: 'middle',
    primary: false,
    summary: 'Руки у груди, остриё на противника. Подвижная стойка для укола.',
    description: [
      'Руки подобраны к груди, остриё на противнике. Фиоре замечает, что она лучше работает с длинным мечом.',
      'Короткая стойка не стоит на месте: из неё колют и уходят в другие стойки.'
    ],
    keyPoints: ['Остриё всегда на линии'],
    techniques: ['punta'],
    brokenBy: ['rompere-di-punta'],
    sources: [fioreBase]
  },
  {
    id: 'coda-longa',
    name: { original: 'Posta di Coda Longa', ru: 'Длинный хвост' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Меч сзади, остриё к земле. Стойка-ловушка для удара снизу.',
    description: [
      'Меч опущен назад к земле, как длинный хвост. Корпус открыт и приглашает противника.',
      'Из неё бьют снизу и уходят в другие стойки. Близка к Nebenhut немецкой школы.'
    ],
    techniques: ['sottano', 'mezzano', 'punta', 'fendente'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Он советует в ней ждать: из неё быстро переходят в другие стойки.',
    sources: [fioreBase]
  },
  {
    id: 'posta-di-bicorno',
    name: { original: 'Posta di Bicorno', ru: 'Двурогая стойка' },
    tradition: ['fiore'],
    height: 'middle',
    primary: false,
    summary: 'Руки у груди, крестовина вертикально, остриё вперёд. Держит линию для укола.',
    description: [
      'Руки у груди, крестовина повёрнута вертикально — её концы торчат как два рога. Фиоре пишет, что стойка держится так крепко, будто заперта.',
      'Из неё колют по прямой, а клинок прикрывает лицо.'
    ],
    techniques: ['punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Он подчёркивает, что её остриё всегда остаётся на середине линии.',
    sources: [fioreBase]
  },
  {
    id: 'posta-frontale',
    name: { original: 'Posta Frontale', ru: 'Лобовая стойка', aliases: ['Posta di Corona'] },
    tradition: ['fiore'],
    height: 'high',
    primary: false,
    summary: 'Клинок вертикально перед лицом. Хороша для встречи клинков.',
    description: [
      'Рукоять перед лицом, клинок поднят вертикально. Некоторые учителя называли её «короной».',
      'По Фиоре, это хорошая стойка для скрещивания мечей: из неё встречают удар и колют.'
    ],
    techniques: ['incrosare', 'fendente', 'punta', 'rompere-di-punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Против уколов она хороша: верхний встречает скрещиванием, нижний сбивает к земле.',
    sources: [fioreBase]
  }
]

export const fioreTechniques: Technique[] = [
  // Удары
  {
    id: 'fendente',
    kind: 'strike',
    height: 'high',
    name: { original: 'Fendente', ru: 'Рубящий сверху' },
    tradition: ['fiore'],
    summary: 'Удар сверху вниз: «до зубов» и дальше до Dente di Zenghiaro.',
    description: [
      'Удар сверху по диагонали или вертикально. Фиоре пишет, что фенденте рубит от головы до зубов, а меч проходит до нижней стойки.',
      'Справа — mandritto, слева — roverso. Фенденте одновременно атакует и сбивает чужой клинок.'
    ],
    keyPoints: ['Удар с шагом', 'Меч не останавливается на цели, а проходит вниз'],
    fromGuards: ['posta-di-donna', 'posta-di-donna-sinistra', 'posta-di-finestra', 'posta-frontale'],
    toGuards: ['dente-di-zenghiaro', 'mezza-porta-di-ferro'],
    counters: [],
    related: ['sottano', 'rompere-di-punta'],
    sources: [fioreBase]
  },
  {
    id: 'sottano',
    kind: 'strike',
    height: 'low',
    name: { original: 'Sottano', ru: 'Удар снизу' },
    tradition: ['fiore'],
    summary: 'Восходящий удар от колена до середины лба.',
    description: [
      'Удар снизу вверх по той же линии, что и фенденте, но в обратную сторону. Фиоре пишет, что он идёт от колена до середины лба.',
      'Обычно бьёт по рукам или под защиту, поднятую против удара сверху.'
    ],
    fromGuards: ['tutta-porta-di-ferro', 'dente-di-zenghiaro', 'coda-longa', 'mezza-porta-di-ferro'],
    toGuards: ['posta-di-finestra', 'posta-longa'],
    counters: [],
    related: ['fendente'],
    sources: [fioreBase]
  },
  {
    id: 'mezzano',
    kind: 'strike',
    height: 'middle',
    name: { original: 'Mezzano', ru: 'Средний удар' },
    tradition: ['fiore'],
    summary: 'Поперечный удар между коленом и головой.',
    description: [
      'Горизонтальный удар. Фиоре называет средними удары, идущие поперёк — между коленом и головой.',
      'Справа и слева, часто как продолжение после защиты.'
    ],
    fromGuards: ['posta-di-donna', 'posta-di-donna-sinistra', 'coda-longa'],
    counters: [],
    sources: [fioreBase]
  },
  {
    id: 'punta',
    kind: 'thrust',
    height: 'middle',
    name: { original: 'Punta', ru: 'Укол' },
    tradition: ['fiore'],
    summary: 'Жестокий и смертельный укол — самое короткое действие.',
    description: [
      'Фиоре называет уколы жестокими и смертельными: они идут по прямой и быстрее любого удара.',
      'Колют из стоек, где остриё уже на линии: Posta Breve, Posta Longa, Bicorno, Finestra.'
    ],
    fromGuards: ['posta-breve', 'posta-longa', 'posta-di-bicorno', 'posta-di-finestra', 'dente-di-zenghiaro'],
    counters: [],
    related: ['scambiar-di-punta', 'rompere-di-punta'],
    sources: [fioreBase]
  },

  // Защиты
  {
    id: 'scambiar-di-punta',
    kind: 'defense',
    height: 'middle',
    name: { original: 'Scambiar de Punta', ru: 'Обмен уколами' },
    tradition: ['fiore'],
    summary: 'Против укола: шаг с линии, руки низко, остриё высоко — свой укол вместо его.',
    description: [
      'Противник колет — шаг правой ногой вперёд и в сторону, руки опущены, остриё поднято. Его клинок соскальзывает в сторону, а наш укол входит в лицо или грудь.',
      'Защита и атака в одно действие — как Absetzen немецкой школы.'
    ],
    keyPoints: ['Руки низко, остриё высоко', 'Шаг уводит с линии его укола'],
    fromGuards: ['tutta-porta-di-ferro', 'mezza-porta-di-ferro', 'posta-di-finestra'],
    counters: ['punta'],
    related: ['rompere-di-punta'],
    sources: [fioreBase]
  },
  {
    id: 'rompere-di-punta',
    kind: 'defense',
    height: 'high',
    name: { original: 'Rompere de Punta', ru: 'Сломать укол' },
    tradition: ['fiore'],
    summary: 'Против укола: удар сверху сбивает остриё к земле, затем удар в голову.',
    description: [
      'Противник колет — фенденте с шагом в сторону сбивает его клинок вниз. Пока он поднимает меч, следует удар в голову.',
      'Удобно из высоких стоек, когда противник колет из Posta Longa или Posta Breve.'
    ],
    fromGuards: ['posta-di-donna', 'posta-di-donna-sinistra'],
    counters: ['punta', 'posta-longa', 'posta-breve'],
    related: ['scambiar-di-punta', 'fendente'],
    sources: [fioreBase]
  },
  {
    id: 'colpo-di-villano',
    kind: 'defense',
    height: 'high',
    name: { original: 'Colpo di Villano', ru: 'Против удара крестьянина' },
    tradition: ['fiore'],
    summary: 'Против сильного удара без искусства: встретить серединой, дать скатиться и ударить.',
    description: [
      'Колпо ди виллано — мощный размашистый удар человека без выучки. Фиоре учит ждать его в короткой стойке с левой ногой впереди.',
      'Шаг влево-вперёд, встретить клинок серединой своего и дать ему скатиться к земле. Противник открыт — удар в голову или укол в грудь.'
    ],
    keyPoints: ['Не стоять под ударом — уходить с линии', 'Не принимать удар силой, а отводить'],
    fromGuards: ['mezza-porta-di-ferro', 'tutta-porta-di-ferro'],
    counters: ['fendente'],
    related: ['incrosare'],
    sources: [fioreBase]
  },

  // Связка
  {
    id: 'incrosare',
    kind: 'bind',
    height: 'middle',
    name: { original: 'Incrosare a mezza spada', ru: 'Скрещение серединой' },
    tradition: ['fiore'],
    summary: 'Встреча клинков серединой. Отсюда — по рукам и укол со шагом с линии.',
    description: [
      'Защита встречает удар серединой клинка, и мечи скрещиваются. Фиоре разбирает из этого положения игры широкую (zogho largo) и тесную (zogho stretto).',
      'В широкой игре клинок скользит по рукам противника, шаг уводит с линии, и укол идёт в грудь. Если противник давит, начинается тесная игра: удары навершием, захваты, броски.'
    ],
    fromGuards: ['tutta-porta-di-ferro', 'posta-frontale', 'posta-di-finestra'],
    counters: ['fendente'],
    related: ['colpo-di-pomo', 'colpo-di-villano'],
    sources: [fioreBase]
  },
  {
    id: 'colpo-di-pomo',
    kind: 'wrestling',
    height: 'high',
    name: { original: 'Colpo di Pomo', ru: 'Удар навершием' },
    tradition: ['fiore'],
    summary: 'Тесная игра: шаг вплотную и удар навершием в лицо.',
    description: [
      'Когда клинки скрещены вблизи и противник давит, в тесной игре Фиоре шагает вплотную и бьёт навершием в лицо.',
      'Навершие проходит над или под руками противника; после удара клинок сразу свободен для удара.'
    ],
    fromGuards: [],
    counters: ['incrosare'],
    related: ['incrosare'],
    sources: [fioreBase]
  }
]
