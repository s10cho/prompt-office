#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo=s10cho/prompt-office
command -v gh >/dev/null || { echo 'GitHub CLI 필요: brew install gh'; exit 1; }
command -v git >/dev/null || { echo 'Git 필요'; exit 1; }
gh auth status >/dev/null 2>&1 || { echo 'gh auth login 먼저 실행하세요.'; exit 1; }
[[ "$(gh api user --jq .login)" == s10cho ]] || { echo 's10cho 개인 계정으로 로그인하세요.'; exit 1; }
[[ "$(git remote get-url origin)" == "https://github.com/$repo.git" || "$(git remote get-url origin)" == "git@github.com:$repo.git" ]] || { echo 'origin 불일치'; exit 1; }
[[ "$(git branch --show-current)" == main ]] || { echo 'main 브랜치 필요'; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo '먼저 변경 사항을 커밋하세요.'; exit 1; }
git push origin main
if ! gh api "repos/$repo/pages" >/dev/null 2>&1; then
  gh api --method POST "repos/$repo/pages" -f 'source[branch]=main' -f 'source[path]=/'
else
  echo '기존 Pages 설정은 변경하지 않습니다.'
fi
gh api "repos/$repo/pages" --jq '{html_url,status,source}'
