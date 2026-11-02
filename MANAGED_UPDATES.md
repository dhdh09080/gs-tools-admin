# PMX managed updates

PMX 버전관리 → ZIP과 Extension/manifest.json 동일 버전 등록 → Master 승인 → 등록된 사용자의 업데이트 버튼 → 파일 교체. 전체 clean Windows 후보 ZIP이며 300MB 이하. 업데이트 기능 없는 기존 PC는 최초1회 새 설치본과 기기 등록 필요.

API: https://gs-pmx-release-channel.vercel.app/api/publish
GET은 키/채널 준비 여부만 반환한다. POST는 {releaseId} 및 Master 세션 Bearer가 필요하다. Master 역할/approved 상태는 서버가 검증한다. 원본은 private release-files, 배포물은 private Blob이며 기기 인증과 RSA 서명이 유지된다. DB/RLS/파일 공개 정책을 완화하지 않는다. SQL은 supabase/migrations에 기록한다.

서버 PMX_RELEASE_SIGNING_KEY_PEM(기존 pinned 공개키와 일치)와 PMX_RELEASES_ENABLED 설정이 필요하다. 개인키를 이 저장소나 브라우저에 넣지 않는다. 현재 키 미등록/채널 false로 미활성이다. 기존 signing trust를 변경할 때는 별도 승인/최초 설치본 재배포가 필요하다. 사용자 업데이트는 유휴 상태/현재 확장 ID·권한·서명/해시/설치 버전 확인 후 진행하며 실패 시 기존 파일을 복구한다. Windows 스크립트 실행 정책을 우회하지 않는다.
