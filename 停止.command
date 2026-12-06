#!/bin/bash
# 停止本地开发服务器
cd "$(dirname "$0")"
if [ -f .server.pid ]; then
  kill "$(cat .server.pid)" 2>/dev/null && echo "已停止（PID $(cat .server.pid)）"
  rm -f .server.pid
else
  pkill -f "next dev -p 3210" 2>/dev/null && echo "已停止 3210 端口上的 next dev" || echo "没有正在运行的实例"
fi
