# MY NEXT 20 v2.0
이 패키지는 Supabase 연결 정보가 입력된 클라우드 모드입니다. Google 로그인은 GitHub Pages HTTPS 주소에서 실행하세요. GitHub Pages에는 폴더 내부 전체를 업로드하고 main / root 선택.
클라우드: supabase/schema.sql 실행, js/config.js에 제공된 프로젝트 URL과 Publishable Key 입력 완료. Google OAuth 및 redirect URL은 Supabase Auth에서 설정. 로그인 후 SQL Editor에서 본인 이메일로 허용 계정 등록:
```sql
insert into public.days27_allowed_users(user_id) select id from auth.users where email='YOUR_EMAIL' on conflict do nothing;
```
현재 앱은 days27_planner_records에 기존 범용 JSON 기록을 저장합니다. 나머지 20개 정규화 테이블과 private bucket은 향후 연결용이며 자동 이관하지 않습니다. 기존 로컬 저장 키는 유지합니다. 기존 planner_records 클라우드 데이터는 별도 이관 필요. 사진은 현재 압축된 data URL로 기록에 저장되며 private bucket 직접 업로드는 미구현입니다. 실제 개인정보 입력 전 로그인/RLS 검증 필요. 공개 저장소에 secret/service_role 키 금지.
디자인: 승인 시안에서 캐릭터 영역을 잘라 사용. 기존 SVG 스티커 36종 유지. 시안과 완전히 동일한 화면은 아니며 주간 일정 전용 위젯 등은 후속 개발 대상. 브라우저 및 실제 DB 검증 미실시.

Google 로그인 설정: Supabase Authentication > Providers에서 Google 활성화, URL Configuration에 실제 GitHub Pages 주소 등록. Google Cloud OAuth에는 Supabase가 표시하는 callback URL을 등록하세요. 기존 프로젝트의 다른 서비스 redirect 설정은 유지하세요.
클라우드 모드에서 기존 로컬 백업 복원은 클라우드로 이관되지 않습니다.
