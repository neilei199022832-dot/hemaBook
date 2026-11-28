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
