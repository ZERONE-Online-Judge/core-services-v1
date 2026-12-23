const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const postcss = require("postcss");
const React = require("react");
const { act } = React;
const { renderToStaticMarkup } = require("react-dom/server");
const { createRoot } = require("react-dom/client");
const guide = require("..");

test("both module formats export the same public components and data", async () => {
  const esm = await import("../dist/esm/index.js");
  assert.deepEqual(Object.keys(esm).sort(), Object.keys(guide).sort());
  for (const name of [
    "JudgeLanguageReference",
    "JudgeTimeReference",
    "JudgeMemoryReference",
    "JudgeVerdictReference",
    "JudgeHardwareSpecs",
    "JudgeGuideCommon",
  ]) {
    assert.equal(typeof guide[name], "function");
    const markup = renderToStaticMarkup(React.createElement(guide[name]));
    assert.match(markup, /data-zoj-judge-version="1.1.7"/);
  }
});

test("single execution data preserves exact CPU statistics and sample inputs", () => {
  assert.equal(guide.judgeTimeBenchmark.cases.length, 132);
  assert.equal(Object.keys(guide.judgeTimeSources).length, 132);
  for (const item of guide.judgeTimeBenchmark.cases) {
    const source = guide.judgeTimeSources[item.id];
    const values = source.serialMs;
    assert.equal(values.length, 3);
    assert.equal(item.sampleCount, 3);
    assert.equal(item.runtimeMs.mean, values.reduce((a, b) => a + b) / 3);
    assert.equal(item.runtimeMs.min, Math.min(...values));
    assert.equal(item.runtimeMs.max, Math.max(...values));
    assert.equal(item.serialMaxMs, Math.max(...values));
    assert.ok(
      Math.abs(
        item.runtimeMs.sampleSd -
          Math.sqrt(
            values.reduce((sum, n) => sum + (n - item.runtimeMs.mean) ** 2, 0) /
              2,
          ),
      ) < 1e-10,
    );
    assert.ok(source.source && source.input && source.output);
  }
  assert.equal(guide.judgeMemoryBenchmark.cases.length, 88);
  assert.equal(guide.judgeMemoryBenchmark.measurementCount, 264);
  assert.ok(guide.judgeMemoryBenchmark.cases.every((c) => c.sampleCount === 3));
  assert.ok(
    guide.judgeMemoryBenchmark.cases
      .filter((c) => c.group === "measurement")
      .every((c) => c.expected_status === "accepted"),
  );
  assert.equal(
    guide.judgeTimeBenchmark.snapshotPath,
    "https://contest.zoj.kr/guides/judge-catalog-solo-benchmark-2026-12-15.json",
  );
  assert.equal(
    guide.judgeMemoryBenchmark.snapshotPath,
    "https://contest.zoj.kr/guides/judge-catalog-memory-benchmark-2026-12-15.json",
  );
  const serialized = JSON.stringify([
    guide.judgeTimeBenchmark,
    guide.judgeMemoryBenchmark,
  ]);
  assert.doesNotMatch(
    serialized,
    /loaded_case|batch2000|throughput|contention|queue_wait/,
  );
});

test("hardware shows only dedicated CPU and VM resources", () => {
  const html = renderToStaticMarkup(React.createElement(guide.JudgeHardwareSpecs));
  const document = new JSDOM(html).window.document;
  const rows = [...document.querySelectorAll("dl > div")];
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => row.querySelector("dt").textContent), ["채점 전용 CPU", "채점 VM"]);
  const text = document.querySelector("aside").textContent;
  for (const value of ["Intel Xeon E5-2698 v4 × 2", "전체 40코어 중 채점 전용 32코어", "2.2GHz 고정", "부스트 해제", "8대", "4개", "8vCPU", "14GiB"])
    assert.ok(text.includes(value), value);
  assert.doesNotMatch(text, /호스트|부모|256GiB|128스레드|8GiB/);
  assert.equal(guide.judgeInfrastructure.vm.allocated_physical_cores,
    guide.judgeInfrastructure.vm.planned_count * guide.judgeInfrastructure.vm.physical_host_cores_per_agent);
  assert.equal(guide.judgeInfrastructure.host.physical_cores, 40);
  assert.equal(guide.judgeInfrastructure.runtime_verification.agent_version, "0.4.5");
  assert.equal(guide.judgeInfrastructure.measurement_configuration.agent_version, "0.4.5");
  assert.equal(guide.judgeInfrastructure.measurement_configuration.measured_nodes, 4);
  assert.equal(guide.judgeInfrastructure.vm.max_parallel_testcases, 24);
  assert.equal(
    guide.judgeInfrastructure.runtime_verification.native_runtime_fingerprint,
    guide.judgeInfrastructure.measurement_configuration.native_runtime_fingerprint,
  );
  const markup = renderToStaticMarkup(
    React.createElement(guide.JudgeTimeReference),
  );
  assert.doesNotMatch(markup, /호스트|부모 컨테이너|단일 실측 부모/);
  assert.ok(
    markup.indexOf("하는 일에 따라 달라지는 실행 시간") <
      markup.indexOf("현재 채점 장비와 실행 자원"),
  );
  assert.ok(
    markup.indexOf("현재 채점 장비와 실행 자원") <
      markup.indexOf("내 풀이 언어"),
  );
});

test("all CSS rules stay within the package or its uniquely named portal", () => {
  const css = postcss.parse(
    readFileSync(path.join(__dirname, "../src/styles.css"), "utf8"),
  );
  css.walkRules((rule) => {
    if (rule.parent.type === "atrule" && rule.parent.name.endsWith("keyframes"))
      return;
    for (const selector of postcss.list.comma(rule.selector)) {
      assert.match(
        selector,
        /^\.zoj-judge-(?:guide\b|select-(?:menu|option|group)\b)/,
        selector,
      );
    }
  });
  css.walkAtRules((rule) => {
    if (rule.name.endsWith("keyframes"))
      assert.match(rule.params, /^zoj-judge-/);
  });
  const source = readFileSync(
    path.join(__dirname, "../src/components/Select.tsx"),
    "utf8",
  );
  assert.match(source, /createPortal/);
  assert.doesNotMatch(source, /["']zoj-select/);
});

test("original six cards, calculator, four memory cards, source toggle and verdicts work", async () => {
  const dom = new JSDOM(
    '<!doctype html><html><body><div id="root"></div></body></html>',
    { url: "https://editor.zoj.kr/judge-guide" },
  );
  const previous = {};
  for (const key of [
    "window",
    "document",
    "HTMLElement",
    "HTMLSelectElement",
    "Event",
    "MouseEvent",
    "Node",
  ]) {
    previous[key] = global[key];
    global[key] = dom.window[key];
  }
  previous.IS_REACT_ACT_ENVIRONMENT = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.getElementById("root"));
  try {
    await act(async () =>
      root.render(React.createElement(guide.JudgeGuideCommon)),
    );
    const container = document.getElementById("root");
    assert.equal(
      container.querySelectorAll(
        '[data-zoj-judge-section="time"] .judge-time-profile',
      ).length,
      6,
    );
    assert.equal(
      container.querySelectorAll("#time-language option").length,
      guide.ACTIVE_LANGUAGE_IDS.length +
        guide.historicalJudgeTimeBenchmark.languages.length,
    );
    assert.equal(container.querySelectorAll(".judge-speed-card").length, 4);
    const verdictButtons = [
      ...container.querySelectorAll(".judge-verdict-options button"),
    ];
    assert.deepEqual(
      verdictButtons.map((button) => button.querySelector("span").textContent),
      ["AC", "WA", "CE", "RE", "TLE", "MLE", "OLE", "SYSTEM"],
    );
    assert.equal(
      container.querySelectorAll('[data-zoj-judge-section="hardware"]').length,
      1,
    );
    const language = container.querySelector("#time-language");
    await act(async () => {
      language.value = "historical:python311";
      language.dispatchEvent(new Event("change", { bubbles: true }));
    });
    assert.equal(language.value, "historical:python311");
    for (const currentLanguage of guide.ACTIVE_LANGUAGE_IDS) {
      await act(async () => {
        language.value = currentLanguage;
        language.dispatchEvent(new Event("change", { bubbles: true }));
      });
      assert.equal(container.querySelectorAll(".judge-time-profile").length, 6);
      assert.ok(
        [...container.querySelectorAll(".judge-time-profile strong")].every(
          (value) => !value.textContent.startsWith("—"),
        ),
      );
      assert.ok(container.querySelector(".judge-time-budget"));
      assert.doesNotMatch(container.querySelector(".judge-time-calculator").textContent, /실측 자료가 없어/);
    }
    await act(async () => {
      language.value = "historical:python311";
      language.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const before = container.querySelector(".judge-time-budget").textContent;
    const profile = container.querySelector(".judge-time-profile");
    await act(async () => profile.click());
    assert.equal(profile.getAttribute("aria-pressed"), "true");
    assert.notEqual(
      container.querySelector(".judge-time-budget").textContent,
      before,
    );
    const calculatorSelect = container.querySelector(
      ".judge-time-fields select",
    );
    await act(async () => {
      calculatorSelect.value = "linear";
      calculatorSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    assert.equal(calculatorSelect.value, "linear");
    const source = container.querySelector("details.judge-time-source");
    source.open = true;
    assert.equal(source.open, true);
    assert.ok(source.querySelector("code").textContent.includes("import"));
    const oldMemory = container.querySelector(
      ".judge-speed-card strong",
    ).textContent;
    const memoryButtons = [
      ...container.querySelectorAll(".judge-memory-options button"),
    ];
    await act(async () => memoryButtons[2].click());
    assert.equal(memoryButtons[2].getAttribute("aria-pressed"), "true");
    assert.equal(container.querySelectorAll(".judge-speed-card").length, 4);
    assert.notEqual(
      container.querySelector(".judge-speed-card strong").textContent,
      oldMemory,
    );
    const memoryLanguage = container.querySelector("#memory-language");
    assert.equal(memoryLanguage.querySelectorAll('optgroup[label="현재 실행 환경"] option').length, 22);
    for (const version of ["java25", "kotlin24", "python314", "csharp", "rust2024"]) {
      await act(async () => { memoryLanguage.value = version; memoryLanguage.dispatchEvent(new Event("change", { bubbles: true })); });
      assert.equal(container.querySelectorAll(".judge-speed-card").length, 4);
      assert.ok(container.querySelectorAll(".judge-speed-card")[3].textContent.includes(guide.languageLabel(version)));
    }
    await act(async () => { memoryLanguage.value = "historical:java8"; memoryLanguage.dispatchEvent(new Event("change", { bubbles: true })); });
    assert.equal(container.querySelectorAll(".judge-speed-card").length, 4);
    const wrongAnswers = verdictButtons.filter((b) => b.textContent.includes("오답"));
    assert.equal(wrongAnswers.length, 1);
    await act(async () => wrongAnswers[0].click());
    const detail = container.querySelector(".judge-verdict-detail");
    assert.match(detail.textContent, /출력 형식.*오답/);
    assert.match(detail.querySelector("code").textContent, /값이 다름.*형식이 다름/s);
    await act(async () =>
      language.dispatchEvent(
        new MouseEvent("click", { bubbles: true, detail: 0 }),
      ),
    );
    const portal = document.body.querySelector(".zoj-judge-select-menu");
    assert.ok(portal && !container.contains(portal));
    assert.equal(
      portal.querySelectorAll('[role="option"]').length,
      guide.ACTIVE_LANGUAGE_IDS.length +
        guide.historicalJudgeTimeBenchmark.languages.length,
    );
    const option = [...portal.querySelectorAll('[role="option"]')].find(
      (o) => o.textContent === "C++17",
    );
    await act(async () => option.click());
    assert.equal(language.value, "cpp17");
    assert.equal(document.body.querySelector(".zoj-judge-select-menu"), null);
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete global[key];
      else global[key] = value;
    }
  }
});

test("guide typography stays independent of a 14px or 16px service parent", () => {
  const css = readFileSync(path.join(__dirname, "../src/styles.css"), "utf8");
  const markup = renderToStaticMarkup(
    React.createElement(guide.JudgeGuideCommon),
  );
  const results = [];
  for (const parentSize of [14, 16]) {
    const dom = new JSDOM(
      `<style>${css}</style><main style="font-size:${parentSize}px;font-weight:700">${markup}</main>`,
    );
    try {
      const roots = [
        ...dom.window.document.querySelectorAll(".zoj-judge-guide"),
      ];
      const values = roots.map((root) => {
        const computed = dom.window.getComputedStyle(root);
        assert.equal(
          computed.fontSize,
          root.dataset.zojJudgeSection === "hardware" ? "12px" : "16px",
        );
        assert.equal(computed.fontWeight, "400");
        return [computed.fontSize, computed.fontWeight];
      });
      results.push(values);
    } finally {
      dom.window.close();
    }
  }
  assert.deepEqual(results[0], results[1]);
});

test("the current language table uses the canonical catalog and preserves historical samples", () => {
  const dom = new JSDOM(
    renderToStaticMarkup(React.createElement(guide.JudgeLanguageReference)),
  );
  try {
    const rows = [
      ...dom.window.document.querySelectorAll(".judge-language-table tbody tr"),
    ];
    assert.equal(rows.length, 22);
    for (const profile of guide.ACTIVE_LANGUAGES) {
      const row = rows.find(
        (item) => item.querySelector("th").textContent === profile.label,
      );
      assert.ok(row, profile.id);
      assert.ok(row.textContent.includes(profile.version));
      assert.ok(row.textContent.includes(profile.compileCommand));
      assert.ok(row.textContent.includes(profile.runCommand));
    }
    assert.match(
      dom.window.document.body.textContent,
      /이전 실행 환경.*재채점할 수 없습니다/,
    );
    assert.match(dom.window.document.body.textContent, /-Xss512m/);
    assert.match(dom.window.document.body.textContent, /ActiveProcessorCount=1/);
    assert.match(dom.window.document.body.textContent, /SerialGC/);
    assert.equal(guide.languageProfile("java25").monacoLanguage, "java");
    assert.equal(guide.sourceExtension("rust2024"), ".rs");
    assert.equal(guide.judgeTimeBenchmark.cases.length, 132);
  } finally {
    dom.window.close();
  }
});

test("historical snapshots remain distinct and pressure observations are not forced MLE", () => {
  assert.equal(guide.historicalJudgeTimeBenchmark.cases.length, 36);
  assert.equal(guide.historicalJudgeMemoryBenchmark.cases.length, 16);
  const probe = guide.judgeMemoryBenchmark.cases.filter((c) => c.observationOnly);
  assert.equal(probe.length, 22);
  assert.equal(probe.reduce((n,c) => n + (c.actualStatusCounts.accepted || 0), 0), 6);
  assert.equal(probe.reduce((n,c) => n + (c.actualStatusCounts.memory_limit_exceeded || 0), 0), 60);
  assert.ok(probe.every(c => c.expected_status === null));
});
