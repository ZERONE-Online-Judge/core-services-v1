import { useState, type ComponentType, type ReactNode } from 'react';

type Guidance = { title: string; help: string };
const guidance = new Map<string, Guidance>();

function explain(codes: string, title: string, help: string) {
  for (const code of codes.split(' ')) guidance.set(code, { title, help });
}

explain(
  'IndexError OutOfBounds IndexOutOfBoundsException ArrayIndexOutOfBoundsException StringIndexOutOfBoundsException IndexOutOfRangeException std::out_of_range',
  '인덱스 범위 초과',
  '배열이나 문자열의 범위를 벗어났을 수 있습니다. 길이가 0인 경우와 반복문의 마지막 인덱스를 확인해 보세요.',
);
explain(
  'KeyError',
  '존재하지 않는 키',
  '사전에서 값을 읽기 전에 해당 키가 들어 있는지 확인해 보세요.',
);
explain(
  'ZeroDivisionError DivisionByZero DivideByZeroException',
  '0으로 나누기',
  '나눗셈이나 나머지 연산에서 분모가 0이 되는 입력이 있는지 확인해 보세요.',
);
explain(
  'RecursionError StackOverflowError',
  '호출 스택 한도 초과',
  '재귀 호출이 너무 깊어졌을 수 있습니다. 종료 조건과 최악의 경우의 호출 깊이를 확인해 보세요.',
);
explain(
  'EOFError NoSuchElementException',
  '읽을 데이터 부족',
  '더 읽을 값이 없는 상태에서 입력이나 다음 원소를 요청했을 수 있습니다. 반복 횟수와 입력 형식을 확인해 보세요.',
);
explain(
  'ValueError NumberFormatException FormatException InputMismatchException std::invalid_argument IllegalArgumentException',
  '잘못된 값 또는 형식',
  '함수가 받을 수 없는 값이 전달됐을 수 있습니다. 입력 구분자와 숫자로 변환하는 문자열의 형식을 확인해 보세요.',
);
explain(
  'TypeError',
  '자료형 오류',
  '연산이나 함수 호출에 사용한 값의 자료형과 인수 개수를 확인해 보세요.',
);
explain(
  'NameError ReferenceError UnboundLocalError',
  '변수 참조 오류',
  '이름에 오타가 있거나 값이 할당되기 전에 사용했을 수 있습니다. 조건문을 거치는 경우도 확인해 보세요.',
);
explain(
  'AttributeError',
  '속성 참조 오류',
  '객체에 해당 속성이나 메서드가 있는지, 값이 None인 경우가 있는지 확인해 보세요.',
);
explain(
  'NullPointerException NullReferenceException',
  '비어 있는 참조',
  '객체를 초기화하기 전에 사용했거나 반환값이 비어 있을 수 있습니다. 참조하기 전에 값을 확인해 보세요.',
);
explain(
  'OverflowError OverflowException RangeError std::length_error',
  '값의 범위 초과',
  '계산 결과나 요청한 길이가 허용 범위를 넘는지 확인해 보세요.',
);
explain(
  'ImportError ModuleNotFoundError',
  '모듈 불러오기 오류',
  '모듈 이름과 실행 환경에서 지원하는 라이브러리인지 확인해 보세요.',
);
explain(
  'FileNotFoundError',
  '파일을 찾을 수 없음',
  '파일 경로를 확인해 보세요. 문제의 입력은 표준 입력으로 전달됩니다.',
);
explain(
  'SyntaxError',
  '문법 오류',
  '실행 언어와 버전에 맞는 문법인지, 괄호와 따옴표가 닫혔는지 확인해 보세요.',
);
explain(
  'AssertionError',
  '검증 조건 실패',
  '코드에서 참이라고 가정한 조건이 성립하지 않았습니다. 경계값에서도 조건이 맞는지 확인해 보세요.',
);
explain(
  'MemoryError std::bad_alloc',
  '메모리 할당 실패',
  '필요한 메모리를 확보하지 못했습니다. 배열 크기와 동적 할당 횟수를 확인해 보세요.',
);
explain(
  'SIGSEGV SIGBUS InvalidPointer',
  '잘못된 메모리 접근',
  '배열 범위를 벗어나거나 유효하지 않은 주소에 접근했을 수 있습니다. 인덱스와 포인터, 재귀 깊이를 확인해 보세요.',
);
explain(
  'DoubleFree',
  '메모리 중복 해제',
  '이미 해제한 메모리를 다시 해제하는 경로가 있는지 확인해 보세요.',
);
explain(
  'SIGFPE ArithmeticException',
  '산술 연산 오류',
  '0으로 나누는 경우나 계산 결과가 자료형의 범위를 벗어나는 경우가 있는지 확인해 보세요.',
);
explain(
  'SIGILL',
  '지원하지 않는 명령 실행',
  '실행 환경에서 지원하지 않는 CPU 명령을 사용했거나 잘못된 위치로 실행 흐름이 이동했을 수 있습니다.',
);
explain(
  'SIGPIPE',
  '출력 연결 종료',
  '출력을 받는 쪽이 종료된 뒤에도 쓰기를 시도했을 수 있습니다. 입출력 순서와 종료 조건을 확인해 보세요.',
);
explain(
  'SIGABRT Panic',
  '프로그램 강제 종료',
  '처리하지 않은 예외나 검증 조건 실패 등으로 실행이 중단됐을 수 있습니다. 예외 처리와 종료 조건을 확인해 보세요.',
);

type Props = {
  reason?: string | null;
  className?: string;
  Dialog: ComponentType<{
    title: string;
    eyebrow: string;
    children: ReactNode;
    onClose: () => void;
  }>;
};

export function RuntimeErrorButton({ reason, className = '', Dialog }: Props) {
  const [open, setOpen] = useState(false);
  // Only render known categories. Never interpolate a diagnostic or user output.
  const detail = reason ? guidance.get(reason) : undefined;
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className={`zoj-runtime-trigger ${className}`}
        onClick={() => setOpen(true)}
      >
        런타임 에러
      </button>
      {open && (
        <Dialog
          eyebrow={detail ? `런타임 에러 · ${reason}` : '런타임 에러'}
          title={detail?.title ?? '프로그램이 비정상적으로 종료됐습니다'}
          onClose={() => setOpen(false)}
        >
          <p className="zoj-runtime-help">
            {detail?.help ??
              '이 제출의 기록만으로는 정확한 원인을 확인할 수 없습니다. 입력을 읽는 횟수, 배열 범위, 0으로 나누는 경우를 확인해 보세요.'}
          </p>
        </Dialog>
      )}
    </>
  );
}
