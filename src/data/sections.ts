import type { FunctionalComponent } from 'vue'
import {
  ArrowLeftRight,
  Camera,
  Columns2,
  Compass,
  Crosshair,
  Gamepad2,
  GraduationCap,
  Hand,
  ListOrdered,
  Map as MapIcon,
  Medal,
  NotebookPen,
  ScrollText,
  Shield,
  Swords,
  Timer,
  Trophy,
  UsersRound
} from 'lucide-vue-next'
import { RouteName } from '@/models/RouteName'

/** Раздел приложения. Один список на главную, меню, страницы групп и поиск */
export interface Section {
  name: RouteName
  title: string
  text: string
  icon: FunctionalComponent
  /** Страницы внутри раздела: на них он тоже считается открытым */
  inner?: RouteName[]
}

export interface SectionGroup {
  id: 'learn' | 'train' | 'fight'
  /** Страница группы */
  name: RouteName
  /** Название в меню */
  label: string
  /** Заголовок группы на главной */
  verb: string
  text: string
  icon: FunctionalComponent
  sections: Section[]
}

export const GROUPS: SectionGroup[] = [
  {
    id: 'learn',
    name: RouteName.LearnPage,
    label: 'Учебник',
    verb: 'Теория',
    text: 'Стойки, приёмы и связи между ними.',
    icon: ScrollText,
    sections: [
      { name: RouteName.PathPage, title: 'Прогресс', text: 'Ступени от новичка до мастера, на каждой — экзамен', icon: Medal, inner: [RouteName.ExamPage] },
      { name: RouteName.LessonPage, title: 'Урок дня', text: 'Стойка, атаки из неё, ошибки и серия', icon: ScrollText },
      { name: RouteName.GuardsPage, title: 'Стойки', text: 'Лихтенауэр, Мейер и стойки Фиоре', icon: Shield, inner: [RouteName.GuardPage] },
      { name: RouteName.TechniquesPage, title: 'Техника', text: 'Удары, уколы, защиты, работа в связке', icon: Swords, inner: [RouteName.TechniquePage] },
      { name: RouteName.CombosPage, title: 'Связки', text: 'Серии по трактатам, мельница и конструктор', icon: ListOrdered },
      { name: RouteName.GripsPage, title: 'Хваты', text: 'Обычный хват, большой палец, полумеч', icon: Hand },
      { name: RouteName.DistancePage, title: 'Фазы и дистанция', text: 'Что работает вдали, в связке и в борьбе', icon: ArrowLeftRight },
      { name: RouteName.OpeningsPage, title: 'Четыре зоны', text: 'Куда бить и какая стойка что закрывает', icon: Crosshair },
      { name: RouteName.StrategyPage, title: 'Стратегия', text: 'Против защитника, агрессора, финтёра', icon: Compass },
      { name: RouteName.ComparePage, title: 'Сравнение школ', text: 'Лихтенауэр и Мейер рядом с Фиоре', icon: Columns2 }
    ]
  },
  {
    id: 'train',
    name: RouteName.TrainPage,
    label: 'Практика',
    verb: 'Практика',
    text: 'Проверить память, реакцию и движение, применить приёмы против противника.',
    icon: Timer,
    sections: [
      { name: RouteName.QuizPage, title: 'Самопроверка', text: 'Вопросы по анимациям и связям приёмов', icon: GraduationCap },
      { name: RouteName.TrainerPage, title: 'Тренажёр реакции', text: 'Команды голосом: выполняйте и отвечайте', icon: Timer },
      { name: RouteName.CameraPage, title: 'Проверка по камере', text: 'Камера сверит стойку и удар', icon: Camera },
      { name: RouteName.MasteryPage, title: 'Карта мастерства', text: 'Что освоено, а что пора повторить', icon: MapIcon },
      { name: RouteName.JournalPage, title: 'Журнал тренировок', text: 'Минуты, удары и ошибки по дням', icon: NotebookPen },
          { name: RouteName.TournamentPage, title: 'Турнирная лестница', text: 'Противники открываются по очереди', icon: Trophy, inner: [RouteName.MatchPage] },
      { name: RouteName.OpponentsPage, title: 'Противники', text: 'Свободный бой с любым из восьми', icon: UsersRound, inner: [RouteName.OpponentPage] },
      { name: RouteName.SimulatorPage, title: 'Эмулятор боя', text: 'Ходите за обоих и смотрите подсказки', icon: Gamepad2 }
    ]
  },
]

export const ALL_SECTIONS = GROUPS.flatMap((g) => g.sections)
export const sectionOf = (route: unknown) => ALL_SECTIONS.find((s) => s.name === route || s.inner?.includes(route as RouteName))
export const groupOf = (route: unknown) =>
  GROUPS.find((g) => g.name === route || g.sections.some((s) => s.name === route || s.inner?.includes(route as RouteName)))
