# 새 작품 가이드 만들기

화면과 동작은 공통 파일(`assets/lectio-guide.js`, `assets/lectio-guide.css`)이 맡는다. 새 작품은 폴더 하나와 JSON 하나로 만든다.

## 순서

1. 폴더: `iliad/`를 본떠 `<작품 id>/` 폴더를 만든다(예: `oresteia/`). 폴더 이름이 주소가 된다.
2. 페이지: `iliad/index.html`을 복사해 `LECTIO_GUIDE`, `LECTIO_PREFIX`, `<title>`만 바꾼다.
3. 내용: `guide.json`을 쓴다. 형식은 아래, 실제 예는 `iliad/guide.json`.
4. 자료: 자료 페이지가 필요하면 `iliad/materials.html`을 복사하고 JSON에 `materials`를 넣는다.
5. 첫 화면: `data/site.json`의 `works`에 작품을 넣고, `current`와 `seasons`의 상태를 고친다. 진도표도 이 목록을 따른다.

## 지킬 것

- prefix: 작품마다 다른 키 앞머리를 쓴다(〈일리아스〉는 `il-`). 한 번 정하면 바꾸지 않는다. 회원 기록이 이 이름으로 저장된다.
- id: `LECTIO_GUIDE`와 JSON의 `id`는 같아야 한다. Supabase `lectio_progress.guide` 값과 기록 옮기기 코드에 쓰인다.
- 기존 작품: 〈일리아스〉의 `id`, `prefix`, 권 번호, 문항 순서를 바꾸지 않는다. 문항을 중간에 넣거나 지우면 회원이 푼 답과 어긋난다. 새 문항은 끝에 붙인다.

## guide.json 형식

- 기본: `id`, `prefix`, `title`(꺾쇠 포함), `docTitle`(브라우저 탭), `label`, `proem`({gr, ko}, 생략 가능), `lede`, `source`(맨 아래 출처), `unit`(권·장·막 등)
- `views`: 메뉴 순서대로. 각 항목 `{id, name, type}`. 네 칸씩 두 줄이 되도록 8개 이하로.
- type `html`: `html`에 화면 내용을 그대로(h2 포함). 읽는 요령, 지도, 모임 화면처럼 형식이 자유로운 화면.
- type `facts`: `title`, `intro`, `cards`[{k 원어, h 제목, p 설명}]. 옆으로 넘기는 카드.
- type `people`: `title`, `intro`, `groups`[{id, name 탭 이름, tag 꼬리표, color sea·wine·bronze·ok·dash, note 생략 가능}], `list`[{g 그룹 id, n 이름, r 로마자, e 별칭, d 설명}]
- type `books`: `title`. 내용은 최상위 `books`, `plans`, `phases`에서 읽는다.
- type `lenses`: `title`, `intro`. 내용은 최상위 `lenses`[{q 질문, w 해당 대목, a 설명 HTML, books 연결할 단위 번호}]
- type `quiz`: `title`, `intro`. 내용은 최상위 `quiz`[{w 범위, q 문제, o 보기, a 정답 번호(0부터), e 해설}]
- `plans`: 읽는 방식[{id, name, labels}]. labels는 방식별 꼬리표 {slow, fast, sup, opt, skip: [색 클래스, 글자]}.
- `phases`: {시작 단위 번호: 구간 이름}. 단위 화면 위에 작게 나온다.
- `books`: 단위마다 {n 번호, t 제목, g 한 줄 내용, modes {plan id: slow·fast·sup·opt·skip}, note 읽는 범위, bridge 건너뛸 때 요약, lineNote 행 번호 안내 표시, pts 읽기 전 카드, qs 읽은 후 문제, cloze 빈칸 줄거리, rep {k, t} 반복 장면 카드}
- `qs` 문제: 객관식 {t:'mc', q, o, a, e}, 단답 {t:'short', q, a:[인정할 답], e}, 서술 {t:'essay', q, a 예시 답}
- `cloze`: 빈칸은 `[[정답]]` 또는 `[[정답|인정할 다른 답]]`.
- `materials`: {translations {href, title, text}, presentations [{title, by, date, href}], links [{title, desc, href}]}. 발제 파일은 작품 폴더 아래 `files/`에 두고 href를 `files/파일이름`으로 쓴다. 올리는 규칙은 `CLAUDE.md`의 '발제 파일 올리기'.
- 읽기 방식 slow·sup·fast인 단위만 진행률에 들어간다.

## 확인

- 400px 폭에서 가로 스크롤이 없는지, 메뉴마다 한 화면만 보이는지 본다.
- 로컬 확인: 저장소 루트에서 `python3 -m http.server` 후 `http://localhost:8000/<작품 id>/`. JSON을 fetch로 읽으므로 파일을 직접 열면 안 보인다.
