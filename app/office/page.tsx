import BuildingPage from '@/components/BuildingPage'
import NoticeHub from '@/components/modules/office/NoticeHub'
import FormHub from '@/components/modules/office/FormHub'
import NoticeWorkbench from '@/components/modules/notice/NoticeWorkbench'
import TaskSorter from '@/components/modules/TaskSorter'
import DocWriter from '@/components/modules/DocWriter'
import OfficeModules from '@/components/modules/OfficeModules'
import ClassFund from '@/components/modules/ClassFund'
import DutyRoster from '@/components/modules/DutyRoster'
import CheckinEmbed from '@/components/modules/CheckinEmbed'
import ClassVote from '@/components/modules/ClassVote'

// 🏢 笃行楼：通知闭环传达 + 表单引擎 + 通知工作台 + 值班/班费 + 班级签到（真实系统嵌入）
//          + 任务排序 + AI 写作（通知专项结构升级） + 班级投票 + 数据资产
// id 供 3D 室内场景家具点击深链（InteriorRoom Clickable → /office#xxx）
export default function OfficePage() {
  return (
    <BuildingPage id="office">
      <section id="notice">
        <NoticeHub />
      </section>
      <section id="forms" className="mt-4">
        <FormHub />
      </section>
      <section id="workbench" className="mt-4">
        <NoticeWorkbench />
      </section>
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div id="duty">
          <DutyRoster />
        </div>
        <div id="fund">
          <ClassFund />
        </div>
      </section>
      <section id="vote" className="mt-4">
        <ClassVote />
      </section>
      <section id="checkin" className="mt-4">
        <CheckinEmbed />
      </section>
      <section id="sort" className="mt-4">
        <TaskSorter />
      </section>
      <section id="write" className="mt-4">
        <DocWriter />
      </section>
      <section id="data" className="mt-4">
        <OfficeModules />
      </section>
    </BuildingPage>
  )
}
