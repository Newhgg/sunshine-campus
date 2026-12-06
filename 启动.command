#!/bin/bash
# 阳光学苑 · 本地启动脚本
# 在项目目录启动 Next.js 开发服务器（端口 3210），并自动打开浏览器
cd "$(dirname "$0")"

PORT=3210
if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "端口 $PORT 已在运行，直接访问： http://127.0.0.1:$PORT/"
  open "http://127.0.0.1:$PORT/"
  exit 0
fi

echo "正在启动 阳光学苑（本地版）…"
nohup ./node_modules/.bin/next dev -p $PORT > ./server.log 2>&1 &
echo $! > .server.pid
sleep 6

if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "启动成功！访问地址： http://127.0.0.1:$PORT/"
  open "http://127.0.0.1:$PORT/"
else
  echo "启动失败，查看 server.log："
  tail -30 ./server.log
fi
