# 번들 라이브러리 출처와 라이선스

아래 배포본을 로컬 파일로 포함했습니다. 앱은 `vendor/supabase.js`, `vendor/jszip.min.js`, `vendor/docx.js`를 상대 경로로 로드하므로 공개 CDN 호출 없이 라이브러리를 사용할 수 있습니다. 아래 URL은 원본 확인용이며 앱 실행에 필요한 CDN 요청이 아닙니다.

| 번들 | 배포본 출처 | 라이선스 원문 |
|---|---|---|
| `supabase.js` — @supabase/supabase-js 2.120.0 | [버전을 고정한 공식 npm 배포본](https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js) · [프로젝트](https://github.com/supabase/supabase-js) | [MIT](licenses/supabase-js-2.120.0-LICENSE.txt) |
| `jszip.min.js` — JSZip 3.10.1 | [버전을 고정한 공식 npm 배포본](https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js) · [프로젝트](https://github.com/Stuk/jszip) | [라이선스 원문 전체](licenses/jszip-3.10.1-LICENSE.txt) |
| `docx.js` — docx 9.6.1 | 설치된 `docx@9.6.1/dist/index.umd.cjs`의 사본 · [동일 버전 공식 배포본](https://cdn.jsdelivr.net/npm/docx@9.6.1/dist/index.umd.cjs) · [프로젝트](https://github.com/dolanmiu/docx) | [MIT](licenses/docx-9.6.1-LICENSE.txt) |

docx 버전은 설치 패키지의 `package.json`에서 확인했으며, 포함된 파일과 설치 UMD 파일의 SHA-256이 같음을 확인했습니다. 라이선스 정리 과정에서 세 번들의 코드를 변경하지 않았습니다. JSZip의 원래 파일 앞부분 고지는 그대로 유지되어 있으며 [고지 사본](licenses/jszip-3.10.1-BANNER.txt)도 포함했습니다. 이 프로젝트는 JSZip이 제공하는 MIT 라이선스 조건을 선택합니다. 배포본의 전체 라이선스 원문에는 GPLv3 대안도 보존되어 있습니다.

## 번들 의존성

`licenses/`에 Supabase의 auth/functions/postgrest/realtime/storage 클라이언트, Phoenix, tslib, iceberg-js와 docx/JSZip에 포함된 XML·해시·압축·브라우저 호환 구성요소의 원문 고지를 함께 보관했습니다. Pako의 MIT 원문과 zlib 소스 고지를 모두 포함했습니다. 라이선스 파일이 README에 포함된 패키지는 해당 라이선스 부분을 그대로 복사했습니다.

세부 파일·버전·출처·SHA-256은 [licenses/sources.json](licenses/sources.json)에 있습니다. docx 의존 버전 확인에는 [공식 9.6.1 태그의 package-lock.json](https://github.com/dolanmiu/docx/blob/9.6.1/package-lock.json)을 사용했습니다. 공통 브라우저 호환 구성요소의 고지는 해당되는 여러 배포 버전을 함께 보존했습니다. iceberg-js 고지는 고정된 storage 패키지가 선언한 최소 버전 0.8.1 배포본에서 가져왔습니다.
