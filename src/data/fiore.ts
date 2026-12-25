import type { Guard, Technique } from '@/models/hema'

const fioreBase = {
  treatise: "Fiore de'i Liberi, Fior di Battaglia (Getty MS Ludwig XV 13)",
  url: "https://wiktenauer.com/wiki/Fiore_de%27i_Liberi/Sword_in_Two_Hands"
}

/**
 * Итальянская школа Фиоре де'и Либери (около 1400 г.): стойки (poste) меча в двух руках,
 * удары и игры широкая (zogho largo) и тесная (zogho stretto).
 * Стоек у Фиоре двенадцать, здесь одиннадцать: нет Dente di Zenghiaro la Mezana (Getty 24v).
 * Точные ссылки на места трактата — в sources.ts.
 */
export const fioreGuards: Guard[] = [
  {
    id: 'posta-di-donna',
    name: { original: 'Posta di Donna', ru: 'Стойка дамы', aliases: ['Posta di Donna la Destra'] },
    tradition: ['fiore'],
    height: 'high',
    primary: false,
    summary: 'Меч на правом плече, клинок висит за спиной. Отсюда идут все семь ударов.',
    description: [
      'Меч лежит на правом плече, левая нога впереди. Словами Фиоре клинок не описывает, а на рисунках он двух видов: висит за спиной остриём вниз или лежит за шеей остриём к противнику. Из этой стойки, по его словам, можно нанести все семь ударов меча.',
      'Сильная атакующая стойка: удар из неё самый мощный, а шаг вперёд правой ногой добавляет ему дистанции. По смыслу близка к Vom Tag немецкой школы, а по виду — к Zornhut.'
    ],
    keyPoints: ['Плечи развёрнуты, рукоять у самого плеча', 'Удар идёт вместе с шагом, без отдельного замаха'],
    mistakes: ['Отводить рукоять от плеча назад перед ударом — замах виден заранее'],
    techniques: ['fendente', 'sottano', 'mezzano', 'punta', 'scambiar-di-punta'],
    brokenBy: [],
    brokenNote:
      'В разделе о мече Фиоре приёма против неё не называет: он пишет, что сама она ломает другие стойки сильными ударами. В разделе о секире ей противостоит Mezza Porta di Ferro: шаг с линии под удар сверху, левая рука берёт клинок посередине — и укол в лицо.',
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
      'Меч на левом плече, правая нога впереди. На рисунке клинок лежит за шеей, остриём к противнику. По Фиоре, она всегда готова к защите и к удару.',
      'Из неё идут сильные удары слева (роверсо). Уколы она сбивает к земле, а в тесную игру входит благодаря умению «traversare» — идти или бить наискось.'
    ],
    keyPoints: ['Руки у левого плеча, локти не задираются'],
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
      'Из «окна» легко колоть и легко перейти в другие стойки. По словам Фиоре, она хорошо умеет и ломать чужой укол, и менять его на свой. Похожа на Ochs немецкой школы.'
    ],
    keyPoints: ['Остриё на лице противника', 'Кисти у головы, а не перед лицом'],
    techniques: ['punta', 'scambiar-di-punta', 'rompere-di-punta', 'incrosare', 'fendente'],
    brokenBy: [],
    brokenNote:
      'В разделе о мече Фиоре приёма против неё не называет: она спорит со всеми стойками, верхними и нижними, и часто меняется, чтобы обмануть. В разделе о секире против «окна» выходит Coda Longa.',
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
      'По Фиоре, в ней может остаться соттано — удар снизу. Сегодня её часто объясняют шире: через это положение проходят почти все удары и уколы.'
    ],
    keyPoints: ['Плечи расслаблены, руки не «заперты»'],
    techniques: ['punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Но её укол, как и любой другой, можно сбить к земле (Rompere de Punta) или обменять на свой (Scambiar de Punta). А если колют оба, пишет он, первым достаёт более длинный.',
    sources: [fioreBase]
  },
  {
    id: 'tutta-porta-di-ferro',
    name: { original: 'Tutta Porta di Ferro', ru: 'Полные железные ворота' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Рукоять у правого бедра, остриё к земле. Очень крепкая: закрывает от любого удара.',
    description: [
      'Левая нога впереди, рукоять у правого бедра. Клинок висит почти отвесно, остриё между стопами. Фиоре называет эту стойку очень крепкой: из неё закрываются от любого удара.',
      'Из «ворот» хорошо встречать удар серединой клинка (Incrosare), ломать укол или менять его на свой, бить снизу.'
    ],
    keyPoints: ['Линию закрывает не сам меч, а его движение вверх', 'Защита идёт вверх вместе с шагом'],
    techniques: ['sottano', 'scambiar-di-punta', 'rompere-di-punta', 'incrosare', 'colpo-di-villano'],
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
      'Правая нога впереди, прямые руки внизу посередине, остриё опущено перед собой. Средней Фиоре называет её потому, что она стоит посередине.',
      'Он пишет, что из неё сильно колют и сильно отбивают чужой меч снизу вверх, а возвращаются в неё ударом сверху — в голову или по рукам. Меч ей нужен длинный. Близка к Alber немецкой школы.'
    ],
    keyPoints: ['Остриё посередине, чтобы укол и защита шли кратчайшим путём'],
    techniques: ['punta', 'sottano', 'fendente'],
    brokenBy: [],
    brokenNote:
      'Приёма Фиоре не называет, но говорит об условии: сломать её трудно, без опасности и без сближения до тесной игры не выйдет. В разделе о секире её соперница — Posta di Donna.',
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
      'Правая нога впереди, руки у левого бедра, остриё круто опущено вперёд. В эту стойку приходит фенденте с правого плеча.',
      'Фиоре пишет, что она бьёт так, как бьёт кабан: сильным уколом снизу вверх в лицо, даже не сходя с места, и возвращается ударом сверху по рукам. Или с уколом быстро шагает передняя нога, и тогда ответный удар идёт в голову и по рукам.'
    ],
    keyPoints: ['Первый укол можно сделать без шага', 'После укола меч сразу поднимается для удара'],
    techniques: ['punta', 'fendente', 'sottano'],
    brokenBy: [],
    brokenNote:
      'В разделе о мече Фиоре приёма против неё не называет и отмечает, что от тесной игры она защищается хорошо. В разделе о секире против неё стоит Posta di Donna: левая нога уходит с линии, и сильный фенденте идёт в голову или по рукам.',
    sources: [fioreBase]
  },
  {
    id: 'posta-breve',
    name: { original: 'Posta Breve', ru: 'Короткая стойка' },
    tradition: ['fiore'],
    height: 'middle',
    primary: false,
    summary: 'Руки у пояса, остриё поднято к противнику. Подвижная стойка для укола.',
    description: [
      'Левая нога впереди, руки у пояса, остриё поднято к лицу противника. Фиоре замечает, что ей нужен длинный меч и что в доспехах она лучше, чем без них.',
      'Короткая стойка не стоит на месте: она всё время движется и ищет, можно ли войти с уколом и шагом.'
    ],
    keyPoints: ['Остриё всегда на линии'],
    techniques: ['punta'],
    brokenBy: [],
    brokenNote:
      'Фиоре не называет приёма против неё. Но её укол, как и любой другой, можно сбить к земле (Rompere de Punta) или обменять на свой (Scambiar de Punta).',
    sources: [fioreBase]
  },
  {
    id: 'coda-longa',
    name: { original: 'Posta di Coda Longa', ru: 'Длинный хвост' },
    tradition: ['fiore'],
    height: 'low',
    primary: false,
    summary: 'Меч сзади, остриё к земле. Стойка ожидания: из неё быстро переходят в другие.',
    description: [
      'Левая нога впереди, меч опущен назад к земле, как длинный хвост. Корпус открыт и приглашает противника.',
      'Фиоре пишет, что она умеет колоть, а впереди закрывается и бьёт; по его стиху, она вредит и вперёд, и назад. Если шагнуть вперёд с фенденте, легко войти в тесную игру. Близка к Nebenhut немецкой школы.'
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
    summary: 'Кисти у подбородка, локти согнуты, остриё поднято к противнику. Держит линию для укола.',
    description: [
      'Кисти перед подбородком, локти согнуты и опущены, клинок поднимается к противнику. Почему стойка «двурогая», Фиоре не объясняет. Он пишет, что она крепка, будто заперта.',
      'Остриё всегда остаётся посередине. По словам Фиоре, она может всё, что может Posta Longa.'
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
      'По Фиоре, она хороша для скрещивания мечей и против уколов. Высокий укол она скрещивает, уходя с линии, низкий сбивает к земле. Или отступает и бьёт фенденте в голову и по рукам.'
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
    summary: 'Удар сверху вниз: рассекает зубы и доходит до колена.',
    description: [
      'Удар сверху по диагонали или вертикально. Фиоре пишет, что фенденте рассекают зубы и доходят до колена. Меч кончает путь в нижней стойке и легко возвращается назад.',
      'Справа — mandritto, слева — roverso. Фенденте одновременно атакует и сбивает чужой клинок.'
    ],
    keyPoints: ['Удар с шагом', 'Меч не останавливается на цели, а проходит вниз'],
    fromGuards: [
      'posta-di-donna',
      'posta-di-donna-sinistra',
      'posta-di-finestra',
      'posta-frontale',
      'mezza-porta-di-ferro',
      'dente-di-zenghiaro',
      'coda-longa'
    ],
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
      'Удар снизу вверх по той же линии, что и фенденте, но в обратную сторону. Фиоре пишет, что он идёт от колена до середины лба, а меч возвращается тем же путём или остаётся в Posta Longa.',
      'Обычно бьёт по рукам или под защиту, поднятую против удара сверху.'
    ],
    fromGuards: ['tutta-porta-di-ferro', 'dente-di-zenghiaro', 'coda-longa', 'mezza-porta-di-ferro', 'posta-di-donna'],
    toGuards: ['posta-longa'],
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
      'Справа его бьют длинным лезвием, слева — коротким. В стихах другой рукописи Фиоре (Pisani Dossi) сказано ещё, что средние удары сбивают уколы в сторону и переходят в фенденте.'
    ],
    fromGuards: ['posta-di-donna', 'posta-di-donna-sinistra', 'coda-longa'],
    counters: ['punta'],
    related: ['fendente'],
    sources: [fioreBase]
  },
  {
    id: 'punta',
    kind: 'thrust',
    height: 'middle',
    name: { original: 'Punta', ru: 'Укол' },
    tradition: ['fiore'],
    summary: 'Жестокий и смертельный укол по средней линии тела.',
    description: [
      'Фиоре называет уколы жестокими и смертельными. В стихах (рукопись Pisani Dossi) сказано, что они убивают больше людей, чем любой удар.',
      'Он различает пять уколов: два верхних, два нижних и один посередине — его колют из Mezza Porta di Ferro, Posta Breve и Posta Longa. Все идут по средней линии тела, от паха до лба.'
    ],
    fromGuards: [
      'posta-breve',
      'posta-longa',
      'posta-di-bicorno',
      'posta-di-finestra',
      'dente-di-zenghiaro',
      'mezza-porta-di-ferro',
      'posta-frontale',
      'posta-di-donna',
      'coda-longa'
    ],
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
      'Противник колет — передняя нога уходит с линии, задняя проходит наискось, тоже в сторону от линии. Руки низко, остриё высоко: клинок пересекает его меч, и укол входит в лицо или грудь.',
      'В какую сторону уходить, Фиоре не пишет. Защита и атака идут одним действием — как в Absetzen немецкой школы.'
    ],
    keyPoints: ['Руки низко, остриё высоко', 'Шаг уводит с линии его укола'],
    fromGuards: ['tutta-porta-di-ferro', 'posta-di-donna', 'posta-di-finestra'],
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
    summary: 'Против укола: удар сверху сбивает остриё к земле, и тут же следует ответный удар.',
    description: [
      'Противник колет — руки идут высоко, и фенденте с шагом с линии ложится поперёк укола серединой клинка. Чужое остриё прибито к земле.',
      'Дальше Фиоре ставит правую ногу на его меч, бьёт коротким лезвием снизу под бороду и сразу рубит сверху по рукам.',
      'Ломать уколы, по его словам, умеют Tutta Porta di Ferro, Donna la Sinestra, Finestra и Frontale.'
    ],
    fromGuards: ['posta-di-finestra', 'tutta-porta-di-ferro', 'posta-di-donna-sinistra', 'posta-frontale'],
    counters: ['punta'],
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
      'Колпо ди виллано — мощный размашистый удар человека без выучки. Фиоре учит ждать его на узком шаге с левой ногой впереди; саму стойку он не называет.',
      'Передняя, левая нога уходит с линии, правая проходит наискось. Удар встречают серединой клинка и дают ему скатиться к земле. Противник открыт — удар в голову или по рукам либо укол в грудь.'
    ],
    keyPoints: ['Не стоять под ударом — уходить с линии', 'Не принимать удар силой, а отводить'],
    fromGuards: ['tutta-porta-di-ferro'],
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
    summary: 'Встреча клинков серединой. Отсюда бьют по рукам и колют с шагом с линии.',
    description: [
      'Защита встречает удар серединой клинка, и мечи скрещиваются. Фиоре разбирает из этого положения игры широкую (zogho largo) и тесную (zogho stretto).',
      'В широкой игре клинок скользит по рукам противника, шаг уводит с линии, и укол идёт в грудь. Из скрещения начинается и тесная игра: удары навершием, захваты, броски. Вести её, по Фиоре, может любой из двоих.'
    ],
    fromGuards: ['tutta-porta-di-ferro', 'posta-frontale', 'posta-di-finestra'],
    counters: ['fendente', 'punta'],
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
      'Клинки скрещены вблизи, правая нога впереди. В тесной игре Фиоре шагает вплотную и бьёт навершием в лицо.',
      'На рисунках навершие проходит над руками противника. В первом варианте левая рука перехватывает его руки, во втором обе остаются на мече — он и показан на анимации. Из того же скрещения можно ударить и фенденте в голову, пока он не закрылся.'
    ],
    fromGuards: [],
    counters: [],
    related: ['incrosare'],
    sources: [fioreBase]
  }
]
