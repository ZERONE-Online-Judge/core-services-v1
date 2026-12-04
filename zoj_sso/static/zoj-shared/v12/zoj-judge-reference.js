// One single-execution reference for Contest, Editor and Problems.
const datasetUrl = new URL('./judge-reference.json', import.meta.url);
const stylesheetUrl = new URL('./zoj-judge-reference.css', import.meta.url);
const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}
function number(value, unit = '') {
  return Number.isFinite(value) ? `${format.format(value)}${unit}` : '—';
}
function seconds(ms) {
  if (!Number.isFinite(ms)) return '—';
  if (ms > 0 && ms < 1) return '<0.001초';
  return `${(ms / 1000).toLocaleString('ko-KR', { maximumFractionDigits: 3 })}초`;
}
function table(headers, rows, caption) {
  const wrap = el('div', null, 'table-scroll'); const node = el('table');
  node.append(el('caption', caption, 'sr-only'));
  const head = el('thead'); const titles = el('tr');
  for (const text of headers) { const cell = el('th', text); cell.scope = 'col'; titles.append(cell); }
  head.append(titles); node.append(head); const body = el('tbody');
  for (const values of rows) {
    const row = el('tr');
    values.forEach((value, index) => {
      const cell = el(index ? 'td' : 'th'); if (!index) cell.scope = 'row';
      if (value instanceof Node) cell.append(value); else cell.textContent = String(value);
      row.append(cell);
    }); body.append(row);
  }
  node.append(body); wrap.append(node); return wrap;
}
function section(title, description) {
  const node = el('section', null, 'section'); const head = el('div', null, 'section-heading');
  head.append(el('h2', title)); if (description) head.append(el('p', description)); node.append(head); return node;
}
function formula(factor, extra, variable, unit) {
  return factor === 1 && extra === 0 ? `${variable} 그대로` : `${factor}${variable}${extra ? ` + ${number(extra)} ${unit}` : ''}`;
}
function runtimeName(data, id) {
  return [...data.runtimes, ...(data.compatibilityRuntimes ?? [])].find(runtime => runtime.id === id)?.name ?? id;
}
function codeDetails(item) {
  const details = el('details', null, 'code-details'); details.append(el('summary', '코드 보기'));
  details.addEventListener('toggle', () => {
    if (!details.open || details.dataset.rendered) return;
    details.dataset.rendered = 'true';
    for (const [title, value] of [['소스 코드', item.source], ['입력', item.input], ['기대 출력', item.output]]) {
      if (value == null) continue; details.append(el('h4', title), el('pre', value));
    }
    if (item.jobParameters) details.append(el('h4', '이 코드의 측정 설정'), el('pre', JSON.stringify(item.jobParameters, null, 2)));
    if (item.sourceSha256) details.append(el('p', `소스 SHA-256 ${item.sourceSha256}`, 'footnote'));
  }); return details;
}
export function validReference(data) {
  return data?.schemaVersion === 2 && data.reportStatus === 'complete'
    && typeof data.hardware?.hostCpu === 'string' && data.hardware.agentCount > 0
    && data.benchmark?.kind === 'single' && Array.isArray(data.benchmark.codeCases) && data.benchmark.codeCases.length > 0
    && Array.isArray(data.runtimes) && data.runtimes.length > 0 && Number.isFinite(Date.parse(data.measuredAt));
}

class ZojJudgeReference extends HTMLElement {
  #root; #body; #request; #connected = false;
  constructor() {
    super(); this.#root = this.attachShadow({ mode: 'open' });
    const css = el('link'); css.rel = 'stylesheet'; css.href = stylesheetUrl.href;
    this.#body = el('div', null, 'judge-reference'); this.#root.append(css, this.#body);
  }
  connectedCallback() { this.#connected = true; void this.#load(); }
  disconnectedCallback() { this.#connected = false; this.#request?.abort(); this.#request = null; }
  async #load() {
    if (this.#request) return;
    const controller = new AbortController(); this.#request = controller;
    const pending = el('p', '채점 안내를 불러오고 있습니다.', 'loading'); pending.setAttribute('role', 'status'); this.#body.replaceChildren(pending);
    try {
      const response = await fetch(datasetUrl, { signal: controller.signal, credentials: 'omit', cache: 'no-cache' });
      if (!response.ok) throw new Error('reference_unavailable');
      const data = await response.json(); if (!validReference(data)) throw new Error('reference_incomplete');
      if (this.#connected) this.#render(data);
    } catch {
      if (controller.signal.aborted || !this.#connected) return;
      const notice = el('div', null, 'load-error'); notice.setAttribute('role', 'status');
      notice.append(el('p', '채점 안내를 가져오지 못했습니다. 잠시 후 다시 확인해 주세요.'));
      const button = el('button', '다시 확인'); button.type = 'button'; button.addEventListener('click', () => void this.#load());
      notice.append(button); this.#body.replaceChildren(notice);
    } finally { if (this.#request === controller) this.#request = null; }
  }
  #render(data) {
    const h = data.hardware; const intro = el('header', null, 'reference-heading');
    intro.append(el('p', 'JUDGING REFERENCE', 'eyebrow'), el('h2', '채점 환경과 실행 기준'),
      el('p', '지원 언어와 자원 제한, 현재 장비에서 측정한 단독 실행 시간을 안내합니다.'));
    const metrics = el('div', null, 'metrics');
    for (const [label, value, description] of [
      ['채점 에이전트', number(h.agentCount, '대'), h.hostCpu],
      ['채점 CPU 클럭', number(h.judgeClockGhz, 'GHz'), '측정 시 고정 클럭'],
      ['테스트 CPU', number(h.cpuPerTestcase, '개'), '테스트마다 논리 CPU 한 개'],
      ['표준출력 상한', number(data.limits.stdoutBytes / 1048576, 'MiB'), '표준오류에도 별도로 같은 상한 적용'],
    ]) { const card = el('article', null, 'metric'); card.append(el('span', label), el('strong', value), el('p', description)); metrics.append(card); }
    const environment = el('details', null, 'details'); environment.append(el('summary', '실행 환경 자세히 보기'),
      table(['항목', '환경'], [
        ['물리 CPU', h.hostCpu], ['에이전트 VM', `${h.agentVcpus} vCPU · ${h.agentMemoryGiB}GiB · 호스트 물리 코어 ${h.agentPhysicalCores}개`],
        ['채점 컨테이너', `${h.agentContainerVcpus} CPU · ${h.agentContainerMemoryGiB}GiB`], ['격리', h.sandbox],
        ['에이전트 버전', h.agentVersion], ['프로세스 수 상한', number(data.limits.pids)],
      ], '공용 채점 실행 환경'), el('p', `구성 확인 ${data.configurationDate} · 실제 ${data.runtimeVerification.nodeCount}대의 컴파일러·런타임 버전과 실행 소스가 같음을 확인했습니다.`, 'footnote'));
    const verdicts = section('채점 결과', '공용 제출 채점의 최종 판정입니다.');
    verdicts.append(table(['판정', '표시', '의미'], data.verdicts.map(v => [v.code, v.name, v.description]), '공용 제출의 채점 결과'));
    this.#body.replaceChildren(intro, metrics, environment, this.#languages(data), this.#benchmarks(data), verdicts, this.#sources(data));
  }
  #languages(data) {
    const node = section('언어별 시간·메모리 보정', 'T는 문제의 기본 시간(ms), M은 기본 메모리(MiB)입니다. 언어별 값을 직접 지정하거나 자동 보정을 끈 문제는 그 설정을 따릅니다.');
    node.append(table(['언어', '실행 환경', '시간 제한', '메모리 제한', 'T=1,000 / M=256 예시'], data.runtimes.map(r => [
      r.name, r.version, formula(r.timeFactor, r.timeExtraMs, 'T', 'ms'), formula(r.memoryFactor, r.memoryExtraMiB, 'M', 'MiB'),
      `${number(1000 * r.timeFactor + r.timeExtraMs, 'ms')} · ${number(256 * r.memoryFactor + r.memoryExtraMiB, 'MiB')}`,
    ]), '지원 언어와 기본 자동 보정'), el('p', `문제·대회마다 지원 언어가 더 제한될 수 있습니다. 테스트별 재정의, 언어별 직접 설정, 기본값과 자동 보정 순서로 적용하며 실행 최소값은 ${data.limits.minimumTimeMs}ms·${data.limits.minimumMemoryMiB}MiB입니다.`, 'footnote'));
    const commands = el('details', null, 'details'); commands.append(el('summary', '컴파일 명령과 이전 문제 호환 환경'));
    if (data.compatibilityRuntimes?.length) commands.append(table(['호환 ID', '실행 환경'], data.compatibilityRuntimes.map(r => [r.id, r.version]), '이전 문제의 호환 실행 환경'));
    commands.append(el('p', '/benchmark-job은 재현용 경로 예시이며 실제 제출은 별도의 격리 디렉터리에서 실행합니다.', 'footnote'));
    for (const r of [...data.runtimes, ...(data.compatibilityRuntimes ?? [])]) {
      commands.append(el('h3', r.name));
      if (r.compileCommand?.length) commands.append(el('h4', '컴파일·실행 전 검사'), el('pre', r.compileCommand.join(' ')));
      if (r.runCommand?.length) commands.append(el('h4', '실행 명령 · 자원 플래그 적용 전'), el('pre', r.runCommand.join(' ')));
      if (r.jvmExample?.run_command?.length) commands.append(el('p', `기본 메모리 256MiB 예시: 보정 후 ${r.jvmExample.sandbox_mib}MiB 중 JVM 힙은 ${r.jvmExample.heap_mib}MiB입니다.`, 'footnote'), el('pre', r.jvmExample.run_command.join(' ')));
    }
    commands.append(el('p', 'JVM 힙 · M은 보정 후 샌드박스 메모리(MiB)', 'footnote'), el('pre', data.measurementPolicy.jvmReserveFormulaMiB));
    node.append(commands); return node;
  }
  #benchmarks(data) {
    const cases = data.benchmark.codeCases;
    const node = section('코드별 단독 실행 시간', `각 코드를 3회씩 단독 실행한 결과입니다. 측정 ${dateFormat.format(new Date(data.measuredAt))} KST`);
    const controls = el('div', null, 'language-filter');
    const language = el('select'); language.setAttribute('aria-label', '측정 코드 언어');
    const all = el('option', '모든 언어'); all.value = ''; language.append(all);
    for (const id of [...new Set(cases.map(c => c.language))]) { const option = el('option', runtimeName(data,id)); option.value = id; language.append(option); }
    language.value = cases.some(c => c.language === 'cpp17') ? 'cpp17' : '';
    const category = el('select'); category.setAttribute('aria-label', '측정 코드 종류');
    for (const [id,label] of [['time','기본 연산'],['guide-memory','메모리 검사'],['guide-general','기타 동작'],['clock-kernel','클럭 확인 코드'],['','전체 코드']]) {
      const option = el('option', label); option.value = id; category.append(option);
    }
    category.value = 'time';
    for (const [text, select] of [['언어',language],['코드',category]]) { const label = el('label',text); label.append(select); controls.append(label); }
    const content = el('div');
    const render = () => {
      const chosen = cases.filter(c => (!language.value || c.language === language.value) && (!category.value || c.category === category.value));
      content.replaceChildren(table(['코드', '표본', 'CPU 평균', 'CPU 최대', '최대 메모리', '기대 / 결과', '원문'], chosen.map(c => [
        c.label, number(c.samples), seconds(c.cpuMs?.mean), seconds(c.cpuMs?.max), number(c.memoryKiB?.max / 1024, 'MiB'),
        `${c.expectedVerdict} / ${c.observedVerdict}`, codeDetails(c),
      ]), '현재 장비에서 코드별 세 번의 단독 실행 측정'));
    };
    language.addEventListener('change',render); category.addEventListener('change',render); render();
    node.append(controls, content, el('p', 'CPU 시간은 테스트 프로그램이 CPU를 사용한 시간입니다. 대기·컴파일·sleep을 포함한 경과 시간과 구분합니다. 메모리 검사 중 MLE는 의도한 기대 판정일 수 있습니다. 다른 종류의 코드와 단순 비교해 언어의 속도 순위를 정하지 마세요.', 'footnote'));
    return node;
  }
  #sources(data) {
    const node = el('details', null, 'details sources'); node.append(el('summary', '측정 방법과 원본 자료'));
    const list = el('ul'); data.methodology.forEach(text => list.append(el('li',text))); node.append(list);
    for (const item of data.additionalMeasurements ?? []) {
      const link = el('a', `${item.label} · ${item.codeCount}개 코드 / ${item.samples}회 ↗`, 'reference-link');
      link.href = item.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      node.append(link, el('p',item.scope,'footnote'));
    }
    const link = el('a','현재 단독 측정표와 코드 JSON ↗','reference-link'); link.href = datasetUrl.href; link.target = '_blank'; link.rel = 'noopener noreferrer';
    node.append(link, el('p',data.historicalNote,'footnote')); return node;
  }
}
if (!customElements.get('zoj-judge-reference')) customElements.define('zoj-judge-reference', ZojJudgeReference);
