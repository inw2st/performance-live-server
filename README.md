# Performance Live Vercel

SchoolLife 수행평가 Live Activity 서버의 `Vercel Hobby` 버전입니다.

이 버전은 상주 서버 대신 다음 구성을 사용합니다.

- Vercel Functions
- GitHub Actions가 `/api/cron/run` 호출
- Vercel Blob Private Store

Vercel 공식 문서 기준으로 Blob은 모든 플랜에서 사용 가능하고, private Blob은 민감한 데이터를 저장할 수 있으며 `get()`으로 함수 안에서 읽어올 수 있습니다.

참고:
- [Vercel Blob](https://vercel.com/docs/vercel-blob)
- [Private Storage](https://vercel.com/docs/storage/vercel-blob/private-storage)
- [GitHub Actions setup note](/Users/minwestt/Documents/xcode%20prj/SchoolLife/performance-live-vercel/GITHUB_ACTIONS_SETUP.md)

## 배포 순서

1. 이 폴더를 별도 GitHub repo로 올리거나 모노레포에서 `Root Directory`를 `performance-live-vercel`로 설정
2. Vercel 프로젝트 생성
3. Storage에서 `Blob` 생성
   권장: `Private` store
4. 아래 환경변수 등록
5. 배포
6. GitHub Actions 시크릿 등록
7. GitHub Actions 워크플로 활성화

## 환경변수

- `API_SECRET`
- `APPLE_TEAM_ID`
- `APPLE_KEY_ID`
- `APPLE_BUNDLE_ID`
- `APPLE_APNS_KEY_P8`
- `APNS_USE_SANDBOX`
- `DEFAULT_TIMEZONE_OFFSET_MINUTES`
- `BLOB_READ_WRITE_TOKEN`

`.p8`는 Vercel 환경변수에서 줄바꿈을 `\n`으로 넣으면 됩니다.

## API

### `POST /api/devices/register`

```json
{
  "deviceId": "iphone-1",
  "userId": "minwestt",
  "timezoneOffsetMinutes": 540,
  "pushToStartToken": "hex-token",
  "liveActivityToken": "hex-token",
  "deviceName": "Min's iPhone"
}
```

### `POST /api/live-activities/token`

```json
{
  "deviceId": "iphone-1",
  "liveActivityToken": "hex-token"
}
```

### `POST /api/reminders/upsert`

```json
{
  "userId": "minwestt",
  "reminder": {
    "id": "20260320-3-literature",
    "dateYmd": "20260320",
    "period": 3,
    "subject": "문학",
    "comment": "수행평가 발표 준비",
    "schoolName": "대전고등학교",
    "enabled": true
  }
}
```

### `POST /api/reminders/delete`

```json
{
  "userId": "minwestt",
  "reminderId": "20260320-3-literature"
}
```

### `GET /api/groups?userId=minwestt`

현재 서버가 계산한 `8시간 묶음` 결과를 반환합니다.

### `GET /api/health`

상태 확인용입니다.

## 동작 방식

- 수행평가는 `dateYmd + period` 기준으로 시작/종료 시각 계산
- `시작 8시간 전`부터 eligible
- eligible 구간이 겹치는 항목은 한 묶음
- 지금 eligible이더라도 더 앞의 일정이 아직 8시간 밖이면 기다렸다가 한 번에 시작
- GitHub Actions가 5분마다 `/api/cron/run` 호출
- 현재 묶음이 없으면 종료 푸시
- 현재 묶음이 새로 생기면 start 푸시
- 같은 묶음이면 update 푸시

## 제한

- 무료 Vercel Hobby는 하루 1회보다 자주 Vercel Cron을 직접 돌릴 수 없어서 GitHub Actions를 사용합니다.
- 그래서 실제 갱신 주기는 `대체로 5분 단위`입니다.
- 서버가 Live Activity를 시작하려면 앱에서 먼저 토큰을 이 서버에 업로드해야 합니다.
- APNs 관련 값이 없으면 계산은 되지만 실제 푸시는 보내지지 않습니다.
