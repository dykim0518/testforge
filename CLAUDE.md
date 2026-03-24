# TestForge - 테스트 관리 도구

## 프로젝트 개요

TestRail/Qase 대안 테스트 관리 도구. 개인용 → 팀용 확장 가능 설계.

## 스택

- Next.js 16 + React 19 + TypeScript
- Drizzle ORM + Neon PostgreSQL
- Tailwind CSS 4 (`@theme inline` 방식)
- Recharts (차트)
- Vercel 배포

## 코딩 컨벤션

- `type` 사용 (`interface` 자제)
- `enum` 금지 → 문자열 리터럴 유니온
- `any` 타입 사용 금지
- `console.log` 대신 적절한 로거 사용
- 경로 별칭 `@/` 사용 (상대경로 3단계 이상 금지)
- 한국어 커뮤니케이션

## 구조

```
src/
├── app/           # 페이지 & API Routes
├── components/    # React 컴포넌트
├── db/            # Drizzle 스키마 & 인스턴스
└── lib/           # 유틸리티, 상수, 검증
```

## 인증

- 없음 (내부 전용)

## DB

- Neon Serverless HTTP 드라이버
- Soft delete (`deletedAt` 컬럼)
- 프로젝트 중심 설계 (모든 데이터 projectId 스코핑)

## 다크 테마

- CSS 변수 기반 (globals.css)
- `@theme inline` Tailwind v4 통합
- 고정 다크 테마 (시스템 설정 무시)

## 주요 타입

```typescript
type CasePriority = "critical" | "high" | "medium" | "low";
type CaseType = "manual" | "automated";
type CaseStatus = "draft" | "active" | "deprecated";
type RunStatus = "pending" | "in_progress" | "completed" | "archived";
type ResultStatus = "passed" | "failed" | "blocked" | "skipped" | "untested";
```

## Git

- 명시적 요청 없으면 commit/push 하지 않음
- `.env*` 파일 직접 수정 금지
