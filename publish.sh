#!/usr/bin/env bash
# 一键提交并推送。用法：./publish.sh "改了什么"
# 有 GITHUB_TOKEN 时走临时请求头推送（token 不落盘），没有就走本机凭据。
set -e
cd "$(dirname "$0")"

msg="${1:-update $(date +%Y-%m-%d\ %H:%M)}"

if [ -z "$(git status --porcelain)" ]; then
  echo "没有改动，跳过。"
  exit 0
fi

git add -A
git commit -m "$msg"
echo "已提交：$(git log --oneline -1)"

if [ -z "$(git remote)" ]; then
  echo "还没有配置远端。先执行：git remote add origin <仓库地址>" >&2
  exit 2
fi

if [ -n "${GITHUB_TOKEN:-}" ]; then
  auth=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\n')
  git -c http.extraheader="AUTHORIZATION: basic $auth" push origin HEAD
else
  git push origin HEAD
fi