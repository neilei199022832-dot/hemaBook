/**
 * Соответствия немецкой школы (Лихтенауэр, Мейер) и итальянской (Фиоре).
 * Это современное сопоставление по форме и назначению — сами мастера друг на друга не ссылаются.
 */
export type Similarity = 'close' | 'partial'

export interface CompareRow {
  german: string
  fiore: string
  similarity: Similarity
  /** Что общего */
  common: string
  /** Чем отличаются */
  diff: string
}

export interface CompareGroup {
  title: string
  rows: CompareRow[]
}

export const SIMILARITY_LABEL: Record<Similarity, string> = {
  close: 'Почти одно и то же',
  partial: 'Похоже по идее'
}

export const COMPARE: CompareGroup[] = [
  {
    title: 'Стойки',
    rows: [
      {
        german: 'vom-tag',
        fiore: 'posta-di-donna',
        similarity: 'close',
        common: 'Меч поднят у плеча или над головой, корпус развёрнут — главная стойка для сильного удара сверху.',
        diff: 'У Фиоре остриё уходит дальше назад, меч лежит на плече. Vom Tag допускает и вертикальный меч над головой.'
      },
      {
        german: 'ochs',
        fiore: 'posta-di-finestra',
        similarity: 'close',
        common: 'Рукоять у виска, остриё направлено в лицо — верхняя угроза уколом.',
        diff: 'Фиоре подчёркивает подвижность «окна»: из него переходят в другие стойки и обманывают. Ochs у Лихтенауэра — одна из четырёх основных.'
      },
      {
        german: 'pflug',
        fiore: 'posta-breve',
        similarity: 'partial',
        common: 'Руки у корпуса, остриё на противнике — средняя угроза уколом.',
        diff: 'В Pflug руки скрещены у правого бедра. В Posta Breve они у пояса посередине, и стойка всё время движется.'
      },
      {
        german: 'langort',
        fiore: 'posta-longa',
        similarity: 'close',
        common: 'Руки вытянуты, остриё в лицо: стойка дистанции и проверки противника.',
        diff: 'У Фиоре это стойка обмана, через которую проходят почти все удары. У Мейера — середина удара: через Langort удар проходит, а заканчивается в Wechsel.'
      },
      {
        german: 'alber',
        fiore: 'mezza-porta-di-ferro',
        similarity: 'close',
        common: 'Руки внизу по центру, остриё к земле: открытый верх как приманка, защита и укол снизу.',
        diff: 'Фиоре считает «железные ворота» крепкой защитной стойкой; у Лихтенауэра Alber — одна из четырёх основных.'
      },
      {
        german: 'schrankhut',
        fiore: 'tutta-porta-di-ferro',
        similarity: 'partial',
        common: 'Меч опущен, остриё у земли сбоку от середины: стойка ждёт удара и встречает его снизу вверх.',
        diff: 'В Schrankhut слева кисти скрещены, остриё у левого бока, а отвечают ударом Krumphau по рукам. В Tutta Porta di Ferro рукоять у правого бедра, и отсюда прежде всего закрываются.'
      },
      {
        german: 'nebenhut',
        fiore: 'coda-longa',
        similarity: 'close',
        common: 'Меч у правого бедра, остриё опущено и отведено назад, корпус открыт и ждёт атаки.',
        diff: 'Coda Longa — «длинный хвост»: меч вытянут дальше назад, и по стиху Фиоре она вредит и вперёд, и назад. Из Nebenhut Мейер отвечает прежде всего ударом Krumphau.'
      },
      {
        german: 'wechsel',
        fiore: 'dente-di-zenghiaro',
        similarity: 'partial',
        common: 'Низкая стойка, из которой удар или укол идёт снизу вверх.',
        diff: 'Wechsel у Мейера бывает с обеих сторон, Dente di Zenghiaro у Фиоре — слева. В обе приходит удар сверху: Zornhau с правого плеча кончается в левом Wechsel, фенденте — в Dente di Zenghiaro.'
      }
    ]
  },
  {
    title: 'Удары и уколы',
    rows: [
      {
        german: 'oberhau',
        fiore: 'fendente',
        similarity: 'close',
        common: 'Удар сверху вниз по диагонали или вертикально.',
        diff: 'Фиоре прямо пишет, что фенденте доходит до колена, — клинок не останавливают на цели.'
      },
      {
        german: 'unterhau',
        fiore: 'sottano',
        similarity: 'close',
        common: 'Восходящий удар снизу, чаще всего по рукам.',
        diff: 'Почти без различий; у Фиоре соттано — зеркальная пара фенденте по одной линии.'
      },
      {
        german: 'mittelhau',
        fiore: 'mezzano',
        similarity: 'close',
        common: 'Горизонтальный удар на уровне корпуса или головы.',
        diff: 'У Мейера это один из четырёх главных ударов, готовят его как Zornhau. Фиоре называет зону — между коленом и головой — и лезвие: справа длинное, слева короткое.'
      },
      {
        german: 'stich',
        fiore: 'punta',
        similarity: 'close',
        common: 'Укол по прямой — самое короткое действие.',
        diff: 'Немецкая школа связывает уколы с четырьмя зонами; Фиоре — со стойками, где остриё уже на линии.'
      }
    ]
  },
  {
    title: 'Защиты',
    rows: [
      {
        german: 'absetzen',
        fiore: 'scambiar-di-punta',
        similarity: 'close',
        common: 'Против укола: отвести его остриё и уколоть в одно действие.',
        diff: 'Absetzen чаще делают из Pflug поворотом рукояти; Scambiar — шагом с линии, руки внизу, остриё вверху.'
      },
      {
        german: 'versetzen',
        fiore: 'rompere-di-punta',
        similarity: 'partial',
        common: 'Защита ударом: встречное действие сбивает атаку и открывает противника.',
        diff: 'Versetzen — общий принцип для ударов и уколов; Rompere de punta — конкретный приём против укола.'
      }
    ]
  },
  {
    title: 'Финты',
    rows: [
      {
        german: 'fehler',
        fiore: 'punta-falsa',
        similarity: 'partial',
        common: 'Показать атаку, дождаться защиты и ударить туда, где её нет.',
        diff: 'После Fehler бьют в другую зону — снова ударом. У Фиоре показывают средний удар в голову, клинок касается чужого меча, а завершает всё укол полумечом с другой стороны.'
      }
    ]
  },
  {
    title: 'Связка и тесная игра',
    rows: [
      {
        german: 'winden',
        fiore: 'incrosare',
        similarity: 'partial',
        common: 'Работа в связке: по давлению клинка решают, колоть или уходить.',
        diff: 'Немецкая школа строит всё на навивании и Fühlen («чувстве»); Фиоре делит связку на широкую и тесную игру.'
      },
      {
        german: 'durchlaufen',
        fiore: 'colpo-di-pomo',
        similarity: 'partial',
        common: 'Ближний бой у меча: когда клинком работать неудобно, в ход идут тело, руки и навершие.',
        diff: 'Durchlaufen — проход под руками и бросок; у Фиоре тесная игра полна ударов навершием, захватов и обезоруживаний.'
      }
    ]
  }
]
