# Prompt Office

AI Knowledge Campus: 넓은 복층 미니어처 오피스를 탐색하며 프롬프트 문서를 열람하는 정적 웹사이트.

- 6개 공간, 60개 Markdown 문서
- 방 클릭, 전체 검색, 문장 복사, 즐겨찾기, 문서 직접 링크
- 모바일 대응, 키보드 탐색, reduced-motion 대응
- 승인된 시안에서 UI 영역을 제외한 배경 이미지와 실제 HTML 인터랙션을 분리. 공간은 2D 이미지 기반이며 실시간 3D는 아님.

## 실행

`python3 -m http.server 8080` 실행 후 `http://localhost:8080` 접속. 빌드와 서버 의존성이 없습니다.

## 배포

Mac에서 GitHub CLI (`brew install gh`)와 Git을 준비하고 `gh auth login`으로 개인 계정 `s10cho`에 로그인합니다. 이미 생성된 저장소를 `git clone https://github.com/s10cho/prompt-office.git`으로 복제한 뒤 `cd prompt-office && bash deploy.sh`를 실행하면 main을 푸시하고 Pages를 main/root로 설정합니다. 기존 작업을 강제로 덮어쓰지 않습니다. 또는 GitHub Settings → Pages → Deploy from a branch → main / (root) → Save를 선택하세요.

예정 주소: https://s10cho.github.io/prompt-office/

## 문서 관리

`data/catalog.json`과 `data/catalog.js`는 동일한 메타데이터를 담고 있으며 `knowledge/` 아래 원본 Markdown 파일이 있습니다. 문서 변경 시 세 파일을 함께 갱신하세요. 각 문장은 프롬프트 엔지니어링 원칙을 실무형으로 재구성한 것으로 개별 문장의 효과를 모델별 A/B 실험으로 입증한 것은 아닙니다.

## 참고

- https://platform.openai.com/docs/guides/prompt-engineering
- https://platform.openai.com/docs/guides/reasoning-best-practices
- https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview
- https://arxiv.org/abs/2303.17651
- https://arxiv.org/abs/2309.11495

GitHub Pages deployment enabled.

## v1.5 운영 기능

- 주간/야간 조명 테마(CSS), 몰입 모드, 중앙 도서관, 운영 공간 3개. 기존 승인 이미지와 공간 경계 유지.
- 공방: 조사 요청문 복사, 프롬프트 조합, 브라우저 로컬 후보 작성. 검토 데스크: 출처 확인 표시, Markdown 내보내기 및 인증된 GitHub 편집 화면 연결. 자동 발행 아님.
- 문서 원본은 `knowledge/<room>/*.md`. 신규 문서 작성 후 `python3 scripts/build-catalog.py`를 실행하고 Markdown과 생성된 두 카탈로그를 함께 커밋. `--check`로 정합성 확인. GitHub에서 문서를 직접 작성한 경우 카탈로그 생성 작업이 별도로 필요합니다.
- 공개 웹에는 비밀키를 저장하지 않습니다. 자동화 관제실은 공개 Actions 기록과 `research-reports` 브랜치의 보고서를 읽습니다. 수집 결과는 자료 후보이며 프롬프트 효과의 실험 증거가 아닙니다.
