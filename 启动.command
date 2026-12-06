#!/bin/bash
# 阳光学苑 · 本地启动脚本
# 生产模式（next start，非 dev）——由 launchd 开机自启；此脚本用于手动启动/兜底
cd "$(dirname "$0")"

PORT=3210
BASE="${NEXT_BASE_PATH:-/campus}"

if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "端口 $PORT 已在运行，直接访问： http://127.0.0.1:$PORT$BASE/"
  open "http://127.0.0.1:$PORT$BASE/"
  exit 0
fi

echo "正在启动 阳光学苑（生产模式）…"
export NODE_ENV=production
export NEXT_BASE_PATH=$BASE
export NEXT_PUBLIC_CHECKIN_URL=/checkin/
export OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://127.0.0.1:11434}"
export OLLAMA_CHAT_MODEL="${OLLAMA_CHAT_MODEL:-qwen3.5:9b}"
export OLLAMA_EMBED_MODEL="${OLLAMA_EMBED_MODEL:-bge-m3}"

nohup ./node_modules/.bin/next start -p $PORT > ./server.log 2>&1 &
echo $! > .server.pid
sleep 5

if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "启动成功！访问地址： http://127.0.0.1:$PORT$BASE/"
  open "http://127.0.0.1:$PORT$BASE/"
else
  echo "启动失败，查看 server.log："
  tail -30 ./server.log
fi
