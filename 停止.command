#!/bin/bash
# 阳光学苑 · 停止脚本
# 停掉本机 3210 上的生产服务（launchd 会按需自动拉起，如需彻底停用请 bootout）
cd "$(dirname "$0")"

PORT=3210
if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  PID=$(lsof -nP -iTCP:$PORT -sTCP:LISTEN -t | head -1)
  echo "正在停止端口 $PORT（PID $PID）…"
  kill "$PID" 2>/dev/null
  sleep 2
  if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
    echo "未响应，强制结束"
    kill -9 "$PID" 2>/dev/null
  fi
  echo "已停止。"
else
  echo "端口 $PORT 本就没有在运行。"
fi
