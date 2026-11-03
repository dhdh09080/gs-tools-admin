# GS Tools Admin — Project Status

Last updated: 2026-10-27

## 2026-10-27 PMX shared services
- Added the fixed-purpose `GET /api/site-services` Node function for address search, project-name address candidates, KMA weather, and readiness flags. Provider credentials are production sensitive server env vars, never frontend settings or repository content.
- Existing static admin UI, Supabase tables/RLS, authentication, membership, approval workflow, and storage are unchanged. PMX extension notes/feedback reuse the current `pmx` program's public notice/approved-release feed and minimal insert inbox.
- See `SITE_SERVICES.md` for endpoint scope, configuration, and posting instructions. Automated checks use isolated fixtures and do not publish notices or submit real feedback. Production/provider checks are recorded in the PMX Windows validation report after deployment.

## Current production
- URL: https://gs-tools-admin.vercel.app/
- Repository: `dhdh09080/gs-tools-admin`
- Branch: `main`
- Vercel: GitHub main auto-deploy is connected.

## Frontend structure
- `index.html` — login/signup shell + admin shell; external assets referenced with cache-busting.
- `styles.css` — Linear/Vercel-inspired light admin UI.
- `app.js` — Supabase auth/data logic, wrapped in an IIFE to avoid browser global name collisions.
- `vercel.json` — no-store cache headers while frontend is being stabilized.

## Implemented
### Authentication
- Login with Supabase email/password.
- Public signup UI.
- Signup fields: name, phone, department, email, password.
- Pending users are blocked from the workspace until approved.

### Roles
- `master`
- `editor`
- `viewer`
- User status: `pending / approved / rejected / suspended`

### Member management
- Master-only member-management menu.
- Approve/reject pending members.
- Viewer/Editor role assignment.
- Suspend/restore.
- Private admin memo.

### Feedback
- Dashboard summary.
- Recent feedback rows open the selected inbox item.
- Program/status filtering.
- Editor/Master status changes and admin notes.
- Viewer read-only behavior.

### Notices
- List notices.
- Editor/Master can create notices.
- Notice can target all programs or one program.

### Programs / releases
- Program list.
- Release upload to Supabase Storage.
- Release candidate status: pending.
- Master approve/reject.
- Approved release updates program latest version.
- Keep latest + immediately previous approved installation files.
- Older release records remain in DB.

## Supabase
Project: `GS Tools Admin`
Project ref: `vzfujgzhxtrtqrzqwtsq`

Main tables:
- `programs`
- `feedback`
- `error_logs`
- `notices`
- `releases`
- `profiles`
- legacy `admin_users`

Storage:
- `feedback-attachments`
- `release-files`

Security:
- RLS enabled on application tables.
- Helper permission functions exist for member/admin/master access.
- Release and member approval policies have been added.

## Master account
- Master email: `daheekoo@gsenc.com`
- Intended method: create directly in Supabase Authentication → Users.
- The profile trigger promotes this email to `master + approved`.
- Do not create the Master account through public signup.
- Master password must remain only in Supabase Auth.

## Current verification state
- Frontend had a sequence of browser initialization errors caused by duplicated/global declarations and classic-script top-level await.
- The app script has since been isolated in an IIFE and externalized.
- Current visible build marker intended for production: `build 2026.10.10-3`.
- Full production login after this stabilization change has not yet been confirmed by the user in chat.
- Before new feature work, verify the deployed build and login once. If an initialization error remains, inspect the deployed asset/source first rather than making speculative edits.

## Next recommended checks
1. Confirm production shows build `2026.10.10-3`.
2. Confirm login button executes without a JavaScript initialization error.
3. Create/verify Master Auth user in Supabase.
4. Login as Master and confirm `회원관리` appears.
5. Test one dummy signup → pending → Master approval → login.
6. Test one dummy release upload → Master approval → latest-version update.
7. Test old release-file cleanup only after two approved releases exist.

## Known future work
- Automatic email sending when feedback is resolved (currently mailto/manual flow unless separately wired).
- Audit/activity history per member and release can be added later.
- Additional program-specific permissions can be added if needed.

## 2026-11-02 · PMX 파일 자동 업데이트 게시
PMX 버전관리에서 전체 ZIP(300MB 이하)과 숫자 버전을 등록한다. Master 승인만 release-channel/api/publish를 호출하고 서버가 Auth/profiles·원본 파일·서명을 확인한 후 publish_pmx_release RPC로 원자 승인한다. 다른 프로그램 승인 흐름은 유지한다. 키/채널 준비 상태를 표시하고 미설정 시 pending을 유지한다. migration 20261102080758/20261102084007 운영 적용. 테스트 서비스6/관리자·클라이언트 합성 UI14 통과. PMX 릴리스0건이며 실제 게시/설치 없음. 현재 서명 개인키 미등록, 채널 비활성으로 최종 활성화는 남아 있다. 기존 설치본은 최초1회 기능 포함 설치본+기기 등록과 허용된 WindowsPowerShell 실행 환경이 필요하다.

## 2026-11-03 · PMX 공개 다운로드와 즉시 배포
Master는 업로드 및 배포 한 번으로 PMX 버전을 서명해 게시한다. Editor의 검토 요청과 배포 실패 시 재시도는 유지한다. 공개 최초 설치 링크 및 키 없이 받는 서명 업데이트를 지원한다. 다른 프로그램의 승인 방식은 유지한다.
