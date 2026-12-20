# 공개 예제 실행

두 API에서 사용하는 예제 추출, 작업 구성, 조회 권한, 결과 변환을 관리한다.
각 서비스가 독립적으로 배포되므로 같은 파일을 복사해 포함한다.
저장소가 나란히 있는 경우 Core 저장소에서 다음 명령으로 동기화한다.

```sh
cp packages/sample-runs/sample_runs.py ../problems_backend_v1/problems_service/
cp packages/sample-runs/sample_runs.py ../judge_backend_v1/app/
```

각 서비스에서 `python -m pytest -q tests/test_sample_runs.py`로 접근 권한과 결과 형식을 확인한다.
예제는 서버에서 선택한 공개 지문만 사용한다. 공용 채점기의 operator_test 작업 중
sample- 접두사가 있는 예제 실행에만 확장된 오류 출력을 사용한다.
내부 실행 경로는 API에서 제거하고 브라우저는 오류를 일반 텍스트로 렌더링한다.
