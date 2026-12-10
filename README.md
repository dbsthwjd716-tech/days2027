# 🐾 보라냥 다이어리 2027

2027년 나의 업스킬링 · 리스킬링을 기록하는 개인 다이어리 웹앱입니다.
빌드 과정이 없는 정적 사이트라서 **GitHub Pages에 파일을 그대로 올리면 바로 동작**합니다.

## 기능

| 메뉴 | 내용 |
|---|---|
| 대시보드 | 오늘 기분 스티커, 할 일, D-Day, 플랜 진행률, 이번 달 수입·지출, 자기계발 투자액 |
| 다이어리 | 연간(12개월 기분 달력·연간 목표) / 월간(큰 칸 달력·스티커·월간 목표와 회고) / 일간(기분·일기·감사 3줄·A/B/C 우선순위 업무·시간 계획) |
| 할 일 | 프랭클린식 A1·B2·C3 우선순위, 상태(할 일·진행·완료·위임·미룸), 플랜 연결 |
| D-Day | 시험·기념일, 매년 반복, D-7부터 강조 |
| 2027 플랜 | 분야별 목표 → 마일스톤 → 진행률 자동 계산, 달성 시 커리어 이력에 자동 추가 |
| 여행 | 날짜별 일정, 준비물 체크리스트, 예산 대비 경비(가계부와 연동) |
| 가계부 | 수입·지출, 카테고리별 예산, 6개월 추이, 자기계발 투자 집계 |
| 갤러리 | 앨범, ⭐ 꼭 기억할 사진, 드래그&드롭 업로드, 그날 일기로 이동 |
| 커리어 | 이력 관리(학력·경력·자격·교육·프로젝트·수상), 이력서 4가지 양식 + PDF 저장, 자기소개서 문항별 작성·글자 수·복제·이력 소재 불러오기 |
| 나만의 게시판 | 게시판 직접 추가, 리스트형·카드형·갤러리형 중 선택, 입력 칸(텍스트·날짜·숫자·선택지·별점·링크) 직접 설계 |
| 설정 | 전체 백업(JSON), 연결 상태 |

## 폴더 구조

```
my-diary-2027/
├─ index.html              ← 시작 페이지
├─ .nojekyll               ← GitHub Pages가 파일을 그대로 쓰도록 하는 빈 파일
├─ css/style.css           ← 디자인 (퍼플 테마)
├─ js/
│  ├─ config.js            ← ★ Supabase URL / 키 입력하는 곳
│  ├─ main.js              ← 화면 이동, 로그인, 메뉴
│  ├─ db.js                ← 데이터 저장 (Supabase 또는 브라우저 저장소)
│  ├─ ui.js                ← 공통 부품 (버튼, 팝업, 날짜 계산 등)
│  ├─ stickers.js          ← 스티커 목록 (이미지 경로 등록)
│  └─ pages/               ← 메뉴별 화면 11개
├─ img/
│  ├─ favicon.svg, logo.svg
│  ├─ stickers/            ← 보라냥 스티커 16종 (기분 8 + 활동 8)
│  └─ bg/                  ← 배경 (발바닥 패턴, 로그인 배경, 대시보드 장식, 일기 줄노트)
├─ supabase/schema.sql     ← DB 테이블 + 보안 정책 (한 번만 실행)
└─ tools/                  ← 스티커를 새로 그릴 때 쓰는 개발용 도구 (앱 실행엔 불필요)
```

## 1단계 · GitHub에 올리기

1. GitHub에서 **New repository** → 이름 `my-diary-2027` → **Public** → Create.
   (무료 계정은 Public 저장소만 Pages를 쓸 수 있어요. 코드에는 개인정보가 없고, 기록은 모두 Supabase에 저장돼요.)
2. 저장소 화면에서 **Add file → Upload files** → 압축을 푼 폴더 **안의 내용 전체**를 끌어다 놓고 **Commit changes**.
   - `.nojekyll`처럼 점으로 시작하는 파일이 안 보이면, 업로드 화면에서 **Create new file** → 이름 `.nojekyll` → 빈 채로 커밋해도 돼요.
3. **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main` / `/(root)` → Save.
4. 1~2분 뒤 `https://<내 아이디>.github.io/my-diary-2027/` 에서 열립니다.
   이때는 아직 **로컬 체험 모드**예요 (이 브라우저에만 저장).

git을 쓴다면:

```powershell
cd my-diary-2027
git init -b main
git add .
git commit -m "보라냥 다이어리 첫 버전"
git remote add origin https://github.com/<내 아이디>/my-diary-2027.git
git push -u origin main
```

## 2단계 · Supabase 연결하기 (어디서든 로그인)

1. [supabase.com](https://supabase.com) → 개인 조직(Organization)에 **New project** (무료, 리전은 Seoul 추천).
2. 왼쪽 **SQL Editor** → `supabase/schema.sql` 내용을 붙여 넣고 **Run**.
   - 테이블 20개, 내 데이터만 보이는 보안 정책(RLS), 비공개 사진 저장소가 만들어집니다.
   - **계정은 1개만** 만들 수 있게 막아 두었어요. 처음 가입한 사람만 쓸 수 있습니다.
3. **Project Settings → API**에서 `Project URL`과 `anon public` 키를 복사 → `js/config.js`에 붙여 넣기:

   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJ...';
   ```

   anon 키는 브라우저에 공개되도록 만들어진 키라 GitHub에 올려도 됩니다. 데이터는 RLS가 지켜요.
   (`service_role` 키는 **절대** 넣지 마세요.)
4. **Authentication → URL Configuration** → Site URL에 `https://<내 아이디>.github.io/my-diary-2027/` 입력.
5. 바뀐 `config.js`를 GitHub에 다시 업로드 → 사이트에서 **"처음이에요 (최초 1회 가입)"** → 이메일 인증 → 로그인.

## 내 컴퓨터에서 미리 보기

ES 모듈을 쓰기 때문에 파일을 더블클릭하면 안 열리고, 간단한 서버가 필요해요.

```powershell
python -m http.server 5500
```

그다음 브라우저에서 `http://localhost:5500` 을 엽니다. (VS Code의 Live Server 확장도 됩니다.)

## 스티커 · 배경 바꾸기

- 스티커는 `img/stickers/<id>.svg` 파일입니다. 같은 이름의 SVG/PNG로 바꾸면 앱 전체에 반영돼요. (PNG면 `js/stickers.js`의 `stickerSrc`에서 확장자를 바꿔 주세요.)
- 새 스티커를 추가하려면 파일을 넣고 `js/stickers.js` 목록에 `{ id, label, group }` 한 줄을 추가하세요.
- 같은 그림체로 새로 그리려면 로컬 서버에서 `tools/make-stickers.html`을 열어 저장하면 됩니다.
- 배경은 `img/bg/` 파일을 바꾸면 됩니다. CSS에서 연결된 위치는 `css/style.css`의 `url('../img/bg/...')`입니다.

## 데이터 백업

**설정 → 전체 백업 내려받기**로 모든 기록을 JSON 파일 하나로 저장할 수 있어요. 한 달에 한 번 백업을 권장합니다.
