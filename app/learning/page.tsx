import BuildingPage from '@/components/BuildingPage'
import TodaySchedule from '@/components/modules/TodaySchedule'
import WeekChart from '@/components/modules/WeekChart'
import DailyProblem from '@/components/modules/DailyProblem'
import Cet4Card from '@/components/modules/Cet4Card'
import LearningAgent from '@/components/modules/LearningAgent'
import KbQuickAsk from '@/components/modules/KbQuickAsk'
import CountdownCard from '@/components/modules/CountdownCard'
import FocusTimer from '@/components/modules/FocusTimer'
import GpaCalc from '@/components/modules/GpaCalc'
import MaterialLibrary from '@/components/modules/MaterialLibrary'
import CourseLinks from '@/components/modules/CourseLinks'
import MistakeBook from '@/components/modules/MistakeBook'

// 📚 博学楼：AI 学习规划 Agent（语音）+ AI 知识库速查（RAG）+ 学习资料共享 + 真实课表
//          + 每日一题 + 四级打卡 + 考试倒计时 + 番茄钟 + 绩点计算器 + 错题本·智能复习（遗忘曲线）
// section/div 的 id 供 3D 室内场景家具点击深链（InteriorRoom Clickable → /learning#xxx）
export default function LearningPage() {
  return (
    <BuildingPage id="learning">
      <section id="agent" className="mb-6">
        <LearningAgent />
      </section>
      <section id="kb" className="mb-6">
        <KbQuickAsk />
      </section>
      <section id="materials" className="mb-6">
        <MaterialLibrary />
      </section>
      <section id="course-links" className="mb-6">
        <CourseLinks />
      </section>
      <section id="mistakes" className="mb-6">
        <MistakeBook />
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <div id="schedule">
          <TodaySchedule />
        </div>
        <div id="problem">
          <DailyProblem />
        </div>
      </section>
      <section className="mt-4 grid gap-4 lg:grid-cols-5">
        <div id="week" className="lg:col-span-3">
          <WeekChart />
        </div>
        <div id="cet4" className="lg:col-span-2">
          <Cet4Card />
        </div>
      </section>
      <section id="tools" className="mt-4 grid gap-4 lg:grid-cols-3">
        <CountdownCard />
        <FocusTimer />
        <GpaCalc />
      </section>
    </BuildingPage>
  )
}