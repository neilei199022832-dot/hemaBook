import { needRefresh } from '@/pwa/register'
import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { RouteName } from '@/models/RouteName'
import { AppLayoutsEnum } from '@/layouts/layouts.types'
import { opponentOf } from '@/simulator/opponents'
import { useHemaStore } from '@/stores/hema'

declare module 'vue-router' {
  interface RouteMeta {
    layout?: AppLayoutsEnum
    title?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/',
      name: RouteName.HomePage,
      component: HomeView,
      meta: { layout: AppLayoutsEnum.default, title: 'Главная' }
    },
    {
      path: '/guards',
      name: RouteName.GuardsPage,
      component: () => import('@/views/GuardsView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Стойки' }
    },
    {
      path: '/guards/:id',
      name: RouteName.GuardPage,
      component: () => import('@/views/GuardPage.vue'),
      props: true,
      meta: { layout: AppLayoutsEnum.default }
    },
    {
      path: '/techniques',
      name: RouteName.TechniquesPage,
      component: () => import('@/views/TechniquesView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Техника' }
    },
    {
      path: '/techniques/:id',
      name: RouteName.TechniquePage,
      component: () => import('@/views/TechniquePage.vue'),
      props: true,
      meta: { layout: AppLayoutsEnum.default }
    },
    {
      path: '/combos',
      name: RouteName.CombosPage,
      component: () => import('@/views/CombosView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Связки' }
    },
    {
      path: '/strategy',
      name: RouteName.StrategyPage,
      component: () => import('@/views/StrategyView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Стратегия' }
    },
    {
      path: '/lesson',
      name: RouteName.LessonPage,
      component: () => import('@/views/LessonView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Урок дня' }
    },
    {
      path: '/mastery',
      name: RouteName.MasteryPage,
      component: () => import('@/views/MasteryView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Карта мастерства' }
    },
    {
      path: '/quiz',
      name: RouteName.QuizPage,
      component: () => import('@/views/QuizView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Самопроверка' }
    },
    {
      path: '/compare',
      name: RouteName.ComparePage,
      component: () => import('@/views/CompareView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Сравнение школ' }
    },
    {
      path: '/distance',
      name: RouteName.DistancePage,
      component: () => import('@/views/DistanceView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Фазы и дистанция' }
    },
    {
      path: '/openings',
      name: RouteName.OpeningsPage,
      component: () => import('@/views/OpeningsView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Четыре зоны' }
    },
    {
      path: '/trainer',
      name: RouteName.TrainerPage,
      component: () => import('@/views/TrainerView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Тренажёр реакции' }
    },
    {
      path: '/camera',
      name: RouteName.CameraPage,
      component: () => import('@/views/CameraView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Проверка техники' }
    },
    {
      path: '/grips',
      name: RouteName.GripsPage,
      component: () => import('@/views/GripsView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Хваты' }
    },
    {
      path: '/simulator',
      name: RouteName.SimulatorPage,
      component: () => import('@/views/SimulatorView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Эмулятор боя' }
    },
    {
      path: '/opponents',
      name: RouteName.OpponentsPage,
      component: () => import('@/views/OpponentsView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Противники' }
    },
    {
      path: '/opponents/:id',
      name: RouteName.OpponentPage,
      component: () => import('@/views/OpponentPage.vue'),
      props: true,
      meta: { layout: AppLayoutsEnum.default, title: 'Противники' }
    },
    {
      path: '/learn',
      name: RouteName.LearnPage,
      component: () => import('@/views/HubView.vue'),
      props: { group: 'learn' },
      meta: { layout: AppLayoutsEnum.default, title: 'Учебник' }
    },
    {
      path: '/train',
      name: RouteName.TrainPage,
      component: () => import('@/views/HubView.vue'),
      props: { group: 'train' },
      meta: { layout: AppLayoutsEnum.default, title: 'Практика' }
    },
    {
      path: '/fight',
      name: RouteName.FightPage,
      // Разделы боя теперь в «Практике»; адрес оставлен для старых ссылок
      redirect: { name: RouteName.TrainPage }
    },
    {
      path: '/path',
      name: RouteName.PathPage,
      component: () => import('@/views/PathView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Прогресс' }
    },
    {
      path: '/path/exam',
      name: RouteName.ExamPage,
      component: () => import('@/views/ExamView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Экзамен' }
    },
    {
      path: '/tournament',
      name: RouteName.TournamentPage,
      component: () => import('@/views/TournamentView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Турнирная лестница' }
    },
    {
      path: '/tournament/:id',
      name: RouteName.MatchPage,
      component: () => import('@/views/MatchView.vue'),
      props: true,
      meta: { layout: AppLayoutsEnum.default, title: 'Турнирная лестница' }
    },
    {
      path: '/journal',
      name: RouteName.JournalPage,
      component: () => import('@/views/JournalView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Журнал тренировок' }
    },
    {
      path: '/:pathMatch(.*)*',
      name: RouteName.NotFound,
      component: () => import('@/views/NotFoundView.vue'),
      meta: { layout: AppLayoutsEnum.default, title: 'Не найдено' }
    }
  ]
})

/** У стойки, приёма и противника заголовок вкладки свой — по имени */
function titleOf(to: RouteLocationNormalized): string | undefined {
  const id = typeof to.params.id === 'string' ? to.params.id : ''
  if (to.name === RouteName.GuardPage || to.name === RouteName.TechniquePage) {
    const t = useHemaStore().getTerm(id)
    return t ? `${t.name.original} — ${t.name.ru}` : undefined
  }
  if (to.name === RouteName.OpponentPage || to.name === RouteName.MatchPage) return opponentOf(id)?.name ?? to.meta.title
  return to.meta.title
}
router.afterEach((to) => {
  const title = titleOf(to)
  document.title = title ? `${title} · HEMA` : 'HEMA — длинный меч'
})

// Вышла новая версия — переход на другую страницу заодно включает её: экран всё равно меняется
router.afterEach((to, from, failure) => {
  if (needRefresh.value && !failure && from.matched.length && to.path !== from.path) window.location.reload()
})
// Файлов прошлой версии может уже не быть ни в кэше, ни на сервере
router.onError((_, to) => {
  if (needRefresh.value) window.location.assign(router.resolve(to).href)
})

export default router
