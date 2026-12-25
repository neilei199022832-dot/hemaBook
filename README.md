# hemaBook

Интерактивный учебник по фехтованию на длинном мече (HEMA). Основа — немецкая традиция Лихтенауэра, дополнительные стойки — по Мейеру, отдельная школа — Фиоре.

Стек: Vue 3 + Vite + TypeScript + Tailwind CSS v4, Pinia, Vue Router, VueUse, lucide-vue-next.

## Запуск

```sh
yarn          # установка зависимостей
yarn dev      # дев-сервер на http://localhost:5173
yarn build    # type-check + сборка
yarn lint     # eslint
yarn format   # prettier
```

## Структура

```
src/
  data/          # контент учебника: guards.ts, techniques.ts; sections.ts — список разделов для главной, меню и поиска
  lesson/        # урок дня, вопросы самопроверки и экзамена
  path/          # ступени «Пути ученика»: темы, экзаменатор, условия экзамена
  simulator/     # бой: ходы, противники, разбор ошибок (review.ts)
  models/        # типы (hema.ts), enum'ы роутов и модалок
  stores/        # pinia: hema (данные, фильтр традиции, прогресс), mastery, journal, ladder, path, modals...
  composables/   # useTheme — тёмная тема и палитры через CSS-переменные
  layouts/       # AppLayout выбирает лейаут по route.meta.layout
  components/    # AppHeader, TermCard, TermChip, TermDetails, ThemeSwitcher...
  views/         # страницы: главная, списки и детальные страницы
  utils/         # подписи для типов, высот, традиций
```

## Как добавить термин

1. Добавить объект в `src/data/guards.ts` или `src/data/techniques.ts` (тип описан в `src/models/hema.ts`).
2. Связи (`techniques`, `brokenBy`, `counters`, `fromGuards`, `related`) указываются по `id` — страницы и обратные связи («против него работает») строятся автоматически.

## Разделы

Разделы собраны в три группы — «Учить», «Тренироваться», «Сражаться». Новый раздел добавляется в `src/data/sections.ts`: он сам появится на главной, в меню и в поиске.

- **Прогресс** — ступени и их экзамены в `src/path/ranks.ts`: сначала вопросы, потом бой с экзаменатором.
- **Турнирная лестница** — противники по возрастанию силы, бой до 3 попаданий. Правила — в `src/stores/ladder.ts`.
- **Журнал тренировок** — тренажёр, камера и бои записываются сами (`src/stores/journal.ts`).
- Ошибки в бою попадают в повторение и на карту мастерства: что считать ошибкой — в `src/simulator/review.ts`.

Всё хранится в `localStorage` этого устройства.

Портреты противников — `public/opponents/<id>.webp`. Если портрет нарисован в SVG, в `src/simulator/opponents.ts` у противника стоит `portrait: 'svg'`; чтобы заменить его картинкой, положите `<id>.webp` и уберите эту строку.

## Тема

Цвета задаются CSS-переменными (`--surface`, `--content`, `--primary`…) в `src/index.css` и превращаются в утилиты Tailwind через `@theme inline`: `bg-surface`, `text-content`, `text-content-secondary`, `border-border-default`, `bg-primary` и т.д. Шорткаты `card`, `btn`, `btn-primary`, `btn-ghost`, `input-base` объявлены через `@utility`.

## Анимированные иллюстрации

`src/fencing/` — движок фигур: поза задаётся положением рукояти, углами клинка и постановкой стоп, руки/ноги достраиваются IK (`rig.ts`), кадры интерполируются (`timeline.ts`; если на прямом пути рукояти ломается кисть, `arc.ts` ведёт её по дуге) и проецируются в SVG с камеры чуть сбоку-сверху (`render.ts`).

- `poses.ts` — опорные стойки (`GUARD`) и хелпер `pose({ leg, x, z, hilt, pitch, yaw, roll, ... })`; позы приёмов — в `germanPoses.ts`, `fiorePoses.ts` и `feintPoses.ts`
- `layout.ts` — расстановка шагов: опорная стопа остаётся на месте, поэтому начальная дистанция на экране может быть больше `distance` сцены. `fixed: true` отключает это
- `steps.ts` — работа ног на переходе: очерёдность стоп, присед, наименьшее время шага (может удлинить `dur`; тогда боец сначала сближается, а клинок идёт в последней части перехода — `BLADE_TIME` в `timeline.ts`)
- `contact.ts` — касание: в кадре с `hit` боец сам подходит или отступает, пока клинок не ляжет на цель. Куда бить, задаёт `zone`: `head` (по умолчанию), `arms` или `body`; высоту, сторону и угол — поза
- `scenes/*.ts` — сцены по id термина: список кадров с подписью, временем, `hit` (вспышка попадания) и `bind` (отметка связки)
- `variants.ts` — тот же приём из другой стойки и против другой стойки. Если прямой путь клинка от стойки к удару неверен, задайте промежуточную позу (`via`) или свою сцену (`build`)
- `components/FencingScene.vue` — проигрывание при наведении/нажатии, шаги, режим «медленно»

Координаты: x — к противнику, y — вверх, z — вправо от фехтовальщика (метры). `pitch`: 0 — клинок вперёд, 90 — вверх, >90 — назад за голову; `yaw`: + вправо.

## Картинки из трактатов

Гравюры Мейера, рисунки краковской рукописи глосс и рукописи Фиоре лежат в `public/plates`, миниатюры 240×180 для списков — в `public/plates/s`. Какая картинка к какому термину относится и что на ней происходит, записано в `src/data/plates.ts`; на странице термина их показывает `components/TermPlates.vue`.

- Новая картинка: положите `<имя>.webp` (до 1000 px по большей стороне) и `s/<имя>.webp`, впишите размер в `IMAGES`, а подпись — в `PLATES`.
- Меняете картинку — дайте файлу новое имя: прежняя остаётся в кэше у тех, кто её уже видел.
- Берите только картинки, которые можно публиковать. Откуда взяты нынешние и на каких правах — в `public/plates/LICENSE.txt`.

## Озвучка

Реплики противников и команды тренажёра записаны заранее: `public/voice/*.mp3`, разметка — `src/data/voiceIndex.json`.
Фразу без записи читает голос устройства, поэтому после правки текстов голоса нужно записать заново:

```sh
python -m venv ../tts && ../tts/Scripts/pip install torch silero-stress lameenc numpy
curl -Lo ../v5_cis_base.pt https://models.silero.ai/models/tts/ru/v5_cis_base.pt
node scripts/voice/phrases.mjs ../phrases.json
../tts/Scripts/python scripts/voice/generate.py ../phrases.json ../v5_cis_base.pt . # в конце можно назвать персонажей
node scripts/voice/merge_index.mjs
```

Кто каким голосом говорит — `VOICES` в `generate.py`, ударения в терминах — `stress.mjs`.
Голоса сделаны моделью Silero `v5_cis_base` по лицензии MIT, её текст — в `public/voice/LICENSE.txt`.
Другие модели Silero (например, `v5_ru`) — только для некоммерческого использования.

## Публикация на GitHub Pages

Сборка и публикация настроены через GitHub Actions (`.github/workflows/deploy.yml`):

1. Создайте репозиторий на GitHub (например, `hemaBook`) и запушьте проект в ветку `main`.
2. В репозитории: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Каждый пуш в `main` собирает сайт и публикует его по адресу `https://<user>.github.io/<repo>/`.

Детали:

- Префикс пути (`base`) при сборке в Actions берётся из имени репозитория. Локально `yarn build` собирает с префиксом `/hemaBook/`; другой можно задать переменной `BASE_PATH`. Для репозитория вида `<user>.github.io` нужен `BASE_PATH=/` — поправьте его в `deploy.yml`.
- В `dist` кладётся копия `index.html` под именем `404.html`, поэтому прямые ссылки на страницы (`/hemaBook/techniques/zornhau`) открываются.
- Альтернатива без Actions: `yarn deploy` собирает проект и выкладывает `dist` в ветку `gh-pages` (пакет `gh-pages`). Тогда в настройках Pages выберите Source: Deploy from a branch → `gh-pages`.
