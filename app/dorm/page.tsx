import BuildingPage from '@/components/BuildingPage'
import LifeGuide from '@/components/modules/LifeGuide'
import NoticeBoard from '@/components/modules/NoticeBoard'
import DormStatus from '@/components/modules/DormStatus'
import PowerMonitor from '@/components/modules/PowerMonitor'
import ReturnReminder from '@/components/modules/ReturnReminder'
import RepairTicket from '@/components/modules/RepairTicket'

// 🏠 辉光苑：生活指南 + 在线状态 + 用电安全监测 + 归寝打卡 + 公告板 + 宿舍报修·AI 分级
// id 供 3D 室内场景家具点击深链（InteriorRoom Clickable → /dorm#xxx）
export default function DormPage() {
  return (
    <BuildingPage id="dorm">
      <div id="guide">
        <LifeGuide />
      </div>
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div id="status">
          <DormStatus />
        </div>
        <div id="power">
          <PowerMonitor />
        </div>
      </section>
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div id="return">
          <ReturnReminder />
        </div>
        <div id="noticeboard">
          <NoticeBoard />
        </div>
      </section>
      <section id="repair" className="mt-4">
        <RepairTicket />
      </section>
    </BuildingPage>
  )
}
