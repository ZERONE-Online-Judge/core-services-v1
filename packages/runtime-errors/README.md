# 런타임 에러 유형

채점 메시지에서 정해진 유형만 추출한다. 출력 원문과 입력값, 파일명은 공개 응답에 포함하지 않는다.
판정은 바꾸지 않으며 원인을 식별하지 못한 경우 공통 안내를 사용한다.
표시 문구는 `packages/problem-workspace-ui/src/RuntimeErrorButton.tsx`에서 관리한다.

두 API는 독립적으로 배포된다. Core 저장소 루트에서 아래 명령으로 동일한 모듈을 동기화한다.

```sh
cp packages/runtime-errors/runtime_errors.py ../problems_backend_v1/problems_service/
cp packages/runtime-errors/runtime_errors.py ../judge_backend_v1/app/
```
