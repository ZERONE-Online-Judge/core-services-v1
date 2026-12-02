# 공통 프로필 사진

계정은 기본 아이디 이니셜, 목록에서 고른 이모지, 직접 올린 사진 중 하나를 표시합니다.
홈·대회·에디터·문제집·관리자에서는 SSO 계정 응답의 `avatar_url`을 먼저 표시하고,
사진이 없거나 로딩에 실패하면 `avatar_emoji`, 아이디 이니셜 순으로 표시합니다.
사진 변경 UI는 각 서비스에서 복제하지 않고 `/account`의 공통 모달을 사용합니다.

## 저장과 전처리

- `PUT /api/account/avatar`: 활성 `zoj_identity` 세션과 SSO와 일치하는 `Origin`이 필요합니다.
  JSON이나 multipart 대신 실제 `image/jpeg`, `image/png`, `image/webp` 바이트를 전송합니다.
- 원본은 최대 10MiB, 5천만 화소, 한 변 16,384픽셀까지 허용합니다.
  움직이는 PNG·WebP, SVG, GIF와 손상된 파일은 거절합니다.
- 브라우저에서 사진 방향을 적용하고 중앙을 정사각형으로 잘라 256×256으로 줄입니다.
  서버는 클라이언트 처리 여부와 관계없이 실제 형식·픽셀 수를 다시 검증하고 같은 처리를 수행합니다.
- 서버는 EXIF·GPS·XMP·ICC 등을 버린 새 WebP만 저장합니다. 최대 저장 크기는 100KiB입니다.
  원본 파일·원본 파일명·메타데이터를 보관하지 않습니다.
- 처리 요청은 계정당 1분에 6회로 제한하고 워커별 동시 이미지 처리는 1개로 제한합니다.
  처리 중 로그아웃되거나 계정이 정지되면 저장 전 세션 재검사에서 거절합니다.

전처리 결과는 기존 `identity-data` 영속 볼륨의 SQLite `account_avatars` 테이블에 저장합니다.
컨테이너를 다시 만들거나 배포해도 유지되며 기존 DB 백업에 포함됩니다.
스키마 초기화는 기존 계정·이모지를 유지하면서 새 테이블과 `avatar_version` 열을 추가합니다.

## 응답과 전환

업로드 응답은 기존 프로필 응답과 같은 `data` 객체이며, `avatar_url`은 설정한 SSO 주소의
`/api/public/avatars/{account_id}/{sha256}.webp` 절대 URL입니다. 사진 바이트나 내부 해시는
프로필 JSON에 포함하지 않습니다. 브라우저 헤더 세션, 서비스 세션·계정 조회,
관리자 사용자 목록·상세·검색도 같은 사진 URL을 제공합니다.

사진 URL은 계정의 공개 프로필 표시용이며 로그인하지 않아도 사진만 가져올 수 있습니다.
항상 WebP와 `nosniff`로 제공하며 `ETag`와 콘텐츠 해시별 1년 immutable 캐시를 지원합니다.
사진 교체 시 URL이 바뀝니다. 서버는 교체·삭제된 이전 사진을 즉시 제거합니다.
이미 브라우저에 캐시된 공개 사진을 원격으로 회수할 수는 없습니다.

사진 업로드는 기존 이모지를 지웁니다. 기존 `PUT /api/account/profile`에서
`avatar_emoji`를 명시하면 사진을 지우고 이모지로 바꿉니다. `avatar_emoji: null`은
기본 이니셜로 되돌립니다. 다른 필드만 바꾸면 사진을 유지합니다.
관리자의 명시적 이모지·기본 프로필 변경에도 같은 전환 규칙을 적용합니다.

## 검증

`python -m pytest tests/test_avatars.py`는 실제 API와 SQLite를 사용해 업로드·세션·Origin,
스트리밍 크기 제한·형식·애니메이션·해상도·방향·메타데이터 제거·영속성·캐시,
공통 계정 정보 전파와 사진/이모지/기본 전환을 검사합니다.

처리 기준은 [Pillow 보안 지침](https://pillow.readthedocs.io/en/stable/handbook/security.html),
[EXIF 방향 처리](https://pillow.readthedocs.io/en/stable/reference/ImageOps.html#PIL.ImageOps.exif_transpose)를 따릅니다.
