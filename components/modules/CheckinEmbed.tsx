'use client'

import { useState } from 'react'
import { ExternalLink, MapPin, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// 班级签到系统嵌入（对接真实生产服务，非演示数据）
// 签到系统是独立 Python 服务（计科三班=9010，四班=9011），本机直接跑即可访问
// 本地版：默认嵌入本机 3班签到服务 http://127.0.0.1:9010/
// 部署环境：可通过 NEXT_PUBLIC_CHECKIN_URL 指向 Caddy Funnel 的 /checkin/ 路径
// 用 iframe 嵌入：本应用作为统一入口，签到数据/后台仍在原服务，真实考勤不迁移
// 可解释为何 iframe 而非重写：数据资产已沉淀、双服务解耦、随时可换班级/端口
const CHECKIN_URL = process.env.NEXT_PUBLIC_CHECKIN_URL || 'http://127.0.0.1:9010/'

export default function CheckinEmbed() {
  const [loaded, setLoaded] = useState(false)

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-cyan-300" /> 班级签到
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">
              <MapPin className="mr-1 h-2.5 w-2.5" /> 教室 GPS 校验
            </Badge>
            <Badge variant="outline" className="border-emerald-500/40 text-[10px] text-emerald-300">
              真实考勤系统
            </Badge>
            <a
              href={CHECKIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300 transition hover:bg-white/10"
              title="新标签打开"
            >
              <ExternalLink className="h-2.5 w-2.5" /> 新窗
            </a>
          </div>
        </div>
        <CardDescription>对接真实签到服务（计科三班 · 本地 9010）· 学生签到 + 班委后台一体化</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="relative h-[560px] w-full bg-slate-950">
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">正在加载签到系统…</div>
          )}
          <iframe
            src={CHECKIN_URL}
            title="班级签到系统"
            onLoad={() => setLoaded(true)}
            className="h-full w-full border-0"
          />
        </div>
      </CardContent>
    </Card>
  )
}