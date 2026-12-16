# hemaBook

Интерактивный учебник по фехтованию на длинном мече (HEMA). Основа — немецкая традиция Лихтенауэра, дополнительные стойки — по Мейеру.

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
  data/          # контент учебника: guards.ts, techniques.ts
  models/        # типы (hema.ts), enum'ы роутов и модалок
  stores/        # pinia: hema (данные, фильтр традиции, прогресс), modals
  composables/   # useTheme — тёмная тема и палитры через CSS-переменные
  layouts/       # AppLayout выбирает лейаут по route.meta.layout
  components/    # AppHeader, TermCard, TermChip, TermDetails, ThemeSwitcher...
  views/         # страницы: главная, списки и детальные страницы
  utils/         # подписи для типов, высот, традиций
```

## Как добавить термин

1. Добавить объект в `src/data/guards.ts` или `src/data/techniques.ts` (тип описан в `src/models/hema.ts`).
2. Связи (`techniques`, `brokenBy`, `counters`, `fromGuards`, `related`) указываются по `id` — страницы и обратные связи («против него работает») строятся автоматически.

## Тема

Цвета задаются CSS-переменными (`--surface`, `--content`, `--primary`…) в `src/index.css` и превращаются в утилиты Tailwind через `@theme inline`: `bg-surface`, `text-content`, `text-content-secondary`, `border-border-default`, `bg-primary` и т.д. Шорткаты `card`, `btn`, `btn-primary`, `btn-ghost`, `input-base` объявлены через `@utility`.

## Анимированные иллюстрации

`src/fencing/` — движок фигур: поза задаётся положением рукояти, углами клинка и постановкой стоп, руки/ноги достраиваются IK (`rig.ts`), кадры интерполируются (`timeline.ts`) и проецируются в SVG с камеры чуть сбоку-сверху (`render.ts`).

- `poses.ts` — опорные стойки (`GUARD`) и хелпер `pose({ leg, x, z, hilt, pitch, yaw, roll, ... })`
- `layout.ts` — расстановка шагов: опорная стопа остаётся на месте, поэтому начальная дистанция на экране может быть больше `distance` сцены. `fixed: true` отключает это
- `steps.ts` — работа ног на переходе: очерёдность стоп, присед, наименьшее время шага (может удлинить `dur`)
- `scenes/*.ts` — сцены по id термина: список кадров с подписью, временем, `hit` (вспышка попадания) и `bind` (отметка связки)
- `components/FencingScene.vue` — проигрывание при наведении/нажатии, шаги, режим «медленно»

Координаты: x — к противнику, y — вверх, z — вправо от фехтовальщика (метры). `pitch`: 0 — клинок вперёд, 90 — вверх, >90 — назад за голову; `yaw`: + вправо.

## Публикация на GitHub Pages

Сборка и публикация настроены через GitHub Actions (`.github/workflows/deploy.yml`):

1. Создайте репозиторий на GitHub (например, `hemaBook`) и запушьте проект в ветку `main`.
2. В репозитории: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Каждый пуш в `main` собирает сайт и публикует его по адресу `https://<user>.github.io/<repo>/`.

Детали:

- Префикс пути (`base`) при сборке в Actions берётся из имени репозитория. Локально `yarn build` собирает с префиксом `/hemaBook/`; другой можно задать переменной `BASE_PATH`. Для репозитория вида `<user>.github.io` нужен `BASE_PATH=/` — поправьте его в `deploy.yml`.
- В `dist` кладётся копия `index.html` под именем `404.html`, поэтому прямые ссылки на страницы (`/hemaBook/techniques/zornhau`) открываются.
- Альтернатива без Actions: `yarn deploy` собирает проект и выкладывает `dist` в ветку `gh-pages` (пакет `gh-pages`). Тогда в настройках Pages выберите Source: Deploy from a branch → `gh-pages`.
