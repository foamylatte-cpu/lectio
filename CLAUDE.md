# 고전독회 Lectio 사이트

호메로스에서 프루스트까지 한 달에 한 권씩 서양 고전을 읽는 동문 독서 모임 '고전독회 Lectio'의 웹사이트. 작품마다 인터랙티브 읽기 가이드를 만들고, 독회 자료를 올리고, 회원별 진도를 기록한다. 운영자는 찬희(챠니). 회원 소통은 네이버 밴드.

지금까지의 경위와 결정은 `docs/HANDOFF.md`, 앞으로 할 일은 `docs/ROADMAP.md`에 있다. 작업 전에 둘 다 읽는다.

## 구조

- 정적 사이트. 빌드 도구 없이 HTML·CSS·JS 그대로 GitHub Pages(`main` 브랜치 루트)로 배포된다. 주소: https://foamylatte-cpu.github.io/lectio/
- `index.html` 첫 화면: 이번 달 작품, 다음 모임, 작품 목록, 시즌별 커리큘럼. 내용은 `data/site.json`에서 읽는다.
- `data/site.json` 사이트 정보: 이번 달 작품(`current`), 다음 모임(`meeting`), 작품 목록(`works`), 커리큘럼(`seasons`). 모임 공지나 작품이 바뀌면 이 파일만 고친다.
- `assets/lectio-guide.js`, `assets/lectio-guide.css` 읽기 가이드 공통 엔진(메뉴, 카드 넘기기, 퀴즈, 빈칸, 진행률, 기록 옮기기). 작품 페이지는 이 둘과 작품 JSON으로 그려진다.
- `iliad/guide.json` 〈일리아스〉 가이드의 내용 전부. 내용을 고칠 때는 이 파일을 고친다. `iliad/index.html`은 껍데기다.
- `iliad/materials.html` 작품 자료(번역본, 회원 발제, 참고 자료). 목록은 `guide.json`의 `materials`. 공통 코드는 `assets/lectio-materials.js`.
- `iliad/translations.html` 〈일리아스〉 원전 번역 세 판본 비교
- `admin/index.html` 회원별 진도표(관리자만). 작품별로 고를 수 있고, 작품 목록은 `data/site.json`을 따른다.
- `assets/lectio-auth.js` 카카오 로그인, 기록 동기화, 이름 입력, 진도표 버튼. 가이드 페이지는 `window.LECTIO_GUIDE`, `LECTIO_PREFIX`, `LECTIO_BASE`를 정한 뒤 이 파일을 불러온다.
- `assets/lectio-site.css` 첫 화면·자료 페이지 공통 스타일
- 새 작품 가이드 만드는 법: `docs/NEW-GUIDE.md`

## 로그인과 저장 (Supabase)

- 프로젝트: `LECTIO Iliad Reading`, ref `schnpycasryainszfsme`, 도쿄 리전, 무료 플랜
- 공개 키(publishable)는 `assets/lectio-auth.js`에 있다. 공개되어도 되는 키다. service_role 키는 절대 코드나 저장소에 넣지 않는다.
- 표: `lectio_profiles`(user_id, display_name, is_admin), `lectio_progress`(user_id, guide, data jsonb, updated_at). RLS로 본인 기록만 읽고 쓰며, 관리자는 모두 읽는다. 회원은 is_admin을 바꿀 수 없다(컬럼 권한).
- 함수: `lectio_is_admin()`, `lectio_ping()`(가벼운 응답용), `lectio_touch()`(updated_at 트리거)
- 가이드 기록은 브라우저 localStorage(작품별 앞머리 키, 〈일리아스〉는 `il-*`)에 먼저 쓰고, 로그인 상태면 1.5초 뒤 `lectio_progress`에 올린다. `<앞머리>updated`(〈일리아스〉는 `il-updated`) 시각으로 기기 간 최신 기록을 고른다.
- 카카오 로그인은 Supabase Kakao provider를 쓴다. 카카오 앱 '고전독회 LECTIO'는 개인 개발자 비즈 앱이고, 동의항목은 닉네임·프로필 사진(필수), 이메일(선택). Supabase가 이메일 권한을 항상 요청하므로 이메일 항목을 끄면 KOE205 오류가 난다.
- Supabase URL 설정: Site URL `https://foamylatte-cpu.github.io/lectio/`, Redirect URLs `https://foamylatte-cpu.github.io/lectio/**`. 사이트 주소를 바꾸면 두 곳 모두 고친다.
- 무료 플랜은 7일간 활동이 없으면 잠긴다. 잠기면 대시보드 또는 Supabase 도구의 restore로 다시 켠다(1년간 복구 가능).

## 반드시 지킬 것

- **GitHub Actions를 쓰지 않는다.** 외부 서비스를 주기적으로 깨우는 예약 워크플로 때문에 계정이 한 달간 정지됐다(2026-11-09 ~ 12-16). GitHub는 Actions를 빌드·테스트·배포 용도로만 쓰라고 했고, 다음 위반은 영구 제한될 수 있다. keepalive, 모니터링, 폴링, 봇 같은 자동화는 GitHub에 두지 않는다.
- 로그인 버튼 옆의 "카카오 공식 로그인 화면으로 이동하며, 비밀번호는 이 사이트에 전달되지 않습니다" 설명을 유지한다. 새 계정이 로그인 버튼 있는 페이지를 올리면 피싱으로 오인될 수 있다.
- 가이드 페이지는 회원이 휴대폰으로 본다. 400px 폭에서 가로 스크롤 없이, 한 화면에 한 가지 내용만 보이도록(메뉴 탭, 카드 넘기기) 만든다. 운영자가 긴 스크롤을 싫어한다.
- 기존 회원 기록과 호환을 지킨다. localStorage 키 이름(작품 JSON의 `prefix`)과 '내 기록 옮기기' 코드 형식(`LECTIO1.` + base64 JSON)을 바꾸지 않는다. 권별 문제는 순서 번호로 저장되므로 기존 문항 사이에 끼워 넣거나 지우지 말고 끝에 붙인다.

## 발제 파일 올리기

- 발제 파일은 사이트에 직접 올린다(운영자 결정, 2026-12-19). 작품 폴더의 `files/`에 넣고, 그 작품 `guide.json`의 `materials.presentations`에 {title, by, date, href: 'files/파일이름'}을 추가한다. 최근 것을 위에.
- 사이트는 공개 주소라 누구나 열 수 있고, 지워도 GitHub 기록에 남는다. 발제자가 공개에 동의한 파일만 올린다. 받을 때 동의 여부를 운영자에게 확인한다.
- 파일 이름은 영문·숫자·하이픈으로: `2027-01-kim-book9.pdf`(연-월-발제자-주제). 가능하면 PDF로 받는다(휴대폰에서 바로 열림). 한글·워드 파일은 내려받기로 열린다.
- 파일 하나는 20MB 이하로. 사진이 많아 크면 PDF로 줄여서 올린다.
- 인터넷 링크는 `materials.links`에 {title, desc 한 줄, href}로 넣는다.

## 편집 원칙

- 존댓말. 회원 안내문은 짧고 직접적으로.
- 작품명은 꺾쇠: 〈일리아스〉, 〈오뒷세이아〉
- 원어는 한국어 뒤에 괄호 없이: 명예 티메 timē, 귀향 νόστος nostos
- 기준 번역은 천병희(도서출판 숲). 원전 번역을 중역보다 우선한다.
- 고유명사 표기는 천병희 번역을 따른다(오뒷세이우스, 아이아스, 트로이아, 올륌포스).
- 행 번호를 적을 때는 그리스어 원전 기준임을 밝힌다. 확인하지 못한 사실은 쓰지 않는다.
- 운영자가 정리 문서에 원하는 형식: 표와 윤곽선 대신 "제목: 설명" 한 줄, 설명은 1~1.5줄. 문서 앞에 선정 경위나 작업 메모를 넣지 않는다.
- 운영자 본인이 직접 페이지를 고치지 않고 Claude를 통해 고친다.

## 커밋과 배포

- `main`에 푸시하면 1~2분 뒤 Pages에 반영된다.
- 커밋 작성자 이메일은 `foamylatte@users.noreply.github.com`을 쓴다.
- 푸시 후 실제 주소에서 메뉴 이동, 권별 화면, 로그인 바가 정상인지 확인한다.
