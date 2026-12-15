/** Стойки и виды ударов, которые узнаёт камера. Само распознавание — в recognize.ts */
export type GuardKey = 'vomTag' | 'ochs' | 'pflug' | 'alber' | 'langort' | 'zornhut' | 'nebenhut'

export const GUARD_INFO: Record<GuardKey, { name: string; ru: string; hint: string; term: string }> = {
  vomTag: { name: 'Vom Tag', ru: 'С крыши', hint: 'руки над головой или у плеча, клинок вверх', term: 'vom-tag' },
  ochs: { name: 'Ochs', ru: 'Бык', hint: 'руки у головы, впереди лица', term: 'ochs' },
  pflug: { name: 'Pflug', ru: 'Плуг', hint: 'руки у пояса, локти согнуты', term: 'pflug' },
  alber: { name: 'Alber', ru: 'Дурак', hint: 'руки внизу и почти прямые', term: 'alber' },
  langort: { name: 'Langort', ru: 'Длинное острие', hint: 'руки вытянуты вперёд', term: 'langort' },
  zornhut: { name: 'Zornhut', ru: 'Стойка гнева', hint: 'руки у плеча, меч за спиной', term: 'zornhut' },
  nebenhut: { name: 'Nebenhut', ru: 'Боковая стойка', hint: 'руки внизу у заднего бедра', term: 'nebenhut' }
}

export type StrikeKind = 'above' | 'below' | 'thrust' | 'zwerch'

export const STRIKE_KIND_LABEL: Record<StrikeKind, string> = {
  above: 'удар сверху',
  below: 'удар снизу',
  thrust: 'укол',
  zwerch: 'горизонтальный удар'
}

/** Какой вид удара засчитывается для приёма учебника */
export const STRIKE_KIND: Record<string, StrikeKind[]> = {
  oberhau: ['above'],
  zornhau: ['above'],
  // Удар по темени заканчивается с высоко поднятыми руками
  scheitelhau: ['above', 'zwerch'],
  // Krumphau бьёт сверху, но кисти часто заканчивают высоко, как в поперечном
  krumphau: ['above', 'zwerch'],
  fendente: ['above'],
  unterhau: ['below'],
  sottano: ['below'],
  stich: ['thrust'],
  punta: ['thrust'],
  zwerchhau: ['zwerch']
}
