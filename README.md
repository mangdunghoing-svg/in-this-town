# IN THIS TOWN

마을 규칙 한 줄이면 "이 마을은" 쇼츠가 되는 사이트입니다.

- **만들기 사이트:** https://mangdunghoing-svg.github.io/in-this-town/
- 상황 설명과 대본은 Claude Opus 5.6(`claude-opus-5-6`)이 씁니다. 대본을 보고 **제작**을 누르거나, **수정**에서 직접 고치거나 Claude에게 다시 쓰게 할 수 있습니다.
- 목소리, 음악, 3D 장면, 영상 인코딩은 모두 보는 사람의 브라우저 안에서 이루어집니다.
- 한 기기에서 3일에 한 번 만들 수 있습니다. 만든 사람에게는 워터마크가 들어간 영상만 보이고, 원본은 개발자 앱에서만 받을 수 있습니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `docs/` | GitHub Pages로 보이는 사이트 (자동으로 만들어진 파일) |
| `src/` | 사이트 원본 코드. `src/ui` 화면, `src/engine` 3D 영상 엔진, `src/audio` 목소리·음악 |
| `server/` | Netlify 서버. 대본 쓰기, 3일 제한, 영상 보관 |

고친 뒤에는 `npm i && node build.mjs`로 `docs/`를 다시 만듭니다.

## 서버 설정 (Netlify → Project configuration → Environment variables)

아무것도 넣지 않아도 Netlify AI Gateway 크레딧으로 동작합니다. 필요할 때만 바꾸세요.

| 이름 | 기본값 | 뜻 |
| --- | --- | --- |
| `MONTHLY_USD` | `1.1` | 한 달에 대본 쓰기에 쓸 수 있는 금액(달러). 넘으면 다음 달까지 멈춥니다 |
| `EFFORT` | `medium` | Claude가 대본에 들이는 생각의 양 (`low`, `medium`, `high`) |
| `ANTHROPIC_API_KEY` | 없음 | 직접 발급한 키를 넣으면 Netlify 크레딧 대신 그 키로 요금이 나갑니다 |
