# GitHub Actions Scheduler Setup

Vercel Hobby 플랜에서는 하루 1회보다 자주 Vercel Cron을 돌릴 수 없어서, GitHub Actions가 대신 `/api/cron/run`을 5분마다 호출합니다.

워크플로 파일:
- [.github/workflows/performance-live-cron.yml](/Users/minwestt/Documents/xcode%20prj/SchoolLife/.github/workflows/performance-live-cron.yml)

## GitHub Secrets

repo Settings -> Secrets and variables -> Actions -> New repository secret

필요한 시크릿:

- `PERFORMANCE_LIVE_CRON_URL`
  예: `https://your-project.vercel.app/api/cron/run`

- `PERFORMANCE_LIVE_CRON_TOKEN`
  `performance-live-vercel`의 `API_SECRET`와 같은 값

## 동작 방식

- GitHub Actions가 5분마다 실행
- Vercel `/api/cron/run`에 POST 요청
- 서버가 Blob 상태를 읽음
- 8시간 묶음 규칙으로 수행평가 그룹 계산
- APNs Live Activity start/update/end 푸시 발송
