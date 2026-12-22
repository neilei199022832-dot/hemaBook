/**
 * Как произносить названия терминов вслух.
 * Немецкие и итальянские слова русский голос читает по буквам, поэтому для них есть язык оригинала
 * (если на устройстве найдётся такой голос) и запись русскими буквами. Дефис делит составное слово:
 * так синтез речи ставит ударение на обе части — «Обер-хау», а не на случайный слог.
 * В несоставных словах («Аль-бер», «Ром-пере») дефис удерживает ударение на начале слова.
 */
export interface Pronunciation {
  lang: 'de' | 'it'
  /** Русскими буквами — для русского голоса */
  ru: string
}

const de = (ru: string): Pronunciation => ({ lang: 'de', ru })
const it = (ru: string): Pronunciation => ({ lang: 'it', ru })

export const PRONUNCIATION: Record<string, Pronunciation> = {
  // Немецкая школа: стойки
  'Vom Tag': de('Фом Таг'),
  Ochs: de('Окс'),
  Pflug: de('Пфлуг'),
  Alber: de('Аль-бер'),
  Langort: de('Ланг-орт'),
  Zornhut: de('Цорн-хут'),
  Schrankhut: de('Шранк-хут'),
  Nebenhut: de('Нэбен-хут'),
  Wechsel: de('Вэксель'),
  // Удары
  Oberhau: de('Обер-хау'),
  Mittelhau: de('Миттель-хау'),
  Unterhau: de('Унтер-хау'),
  Mühle: de('Мюле'),
  Zornhau: de('Цорн-хау'),
  Krumphau: de('Крумп-хау'),
  Zwerchhau: de('Цвэрх-хау'),
  Schielhau: de('Шиль-хау'),
  Scheitelhau: de('Шайтель-хау'),
  Stich: de('Штих'),
  // Работа в связке
  Ansetzen: de('Ан-зэтцен'),
  Schnitt: de('Шнит'),
  Abschneiden: de('Ап-шнайден'),
  'Hende drücken': de('Хэнде дрюкен'),
  Versetzen: de('Фэр-зэтцен'),
  Absetzen: de('Ап-зэтцен'),
  Nachreisen: de('Нах-райзен'),
  Überlaufen: de('Юберлауфен'),
  Winden: de('Винден'),
  Hängen: de('Хэнген'),
  Durchwechseln: de('Дурх-вэксельн'),
  Zucken: de('Цукен'),
  Abnehmen: de('Ап-нэмен'),
  Duplieren: de('Дуплирен'),
  Mutieren: de('Мутирен'),
  Sprechfenster: de('Шпрех-фэнстер'),
  Durchlaufen: de('Дурх-лауфен'),
  Fehler: de('Фэлер'),
  Doppelfehler: de('Доппель-фэлер'),
  // Понятия из реплик мастера
  Vor: de('Фор'),
  Indes: de('Ин-дэс'),
  Fühlen: de('Фюлен'),
  // Итальянская школа: стойки
  'Posta di Donna': it('Поста ди Донна'),
  'Posta di Donna la Sinestra': it('Поста ди Донна ла Синестра'),
  'Posta di Finestra': it('Поста ди Финестра'),
  'Posta Longa': it('Поста Лонга'),
  'Tutta Porta di Ferro': it('Тутта Порта ди Ферро'),
  'Mezza Porta di Ferro': it('Медза Порта ди Ферро'),
  'Dente di Zenghiaro': it('Дэнте ди Дзенгьяро'),
  'Posta Breve': it('Поста Брэве'),
  'Posta di Coda Longa': it('Поста ди Кода Лонга'),
  'Posta di Bicorno': it('Поста ди Бикорно'),
  'Posta Frontale': it('Поста Фронтале'),
  // Удары и игры
  Fendente: it('Фендэнте'),
  Sottano: it('Соттано'),
  Mezzano: it('Медзано'),
  Punta: it('Пунта'),
  'Punta falsa': it('Пунта фальса'),
  'Scambiar de Punta': it('Скамбьяр дэ Пунта'),
  'Rompere de Punta': it('Ром-пере дэ Пунта'),
  'Colpo di Villano': it('Кольпо ди Виллано'),
  'Incrosare a mezza spada': it('Инкрозаре а медза спада'),
  'Colpo di Pomo': it('Кольпо ди Помо'),
  // Шаги
  Passare: it('Пассаре'),
  'Accrescere / Discrescere': it('Аккре-шере, дискре-шере'),
  'Passare a la traversa': it('Пассаре а ла траверса'),
  'Volta stabile': it('Вольта ста-биле'),
  'Mezza volta': it('Медза вольта'),
  'Tutta volta': it('Тутта вольта')
}
