import { judgeInfrastructure as infrastructure } from "../data/judgeInfrastructure.js";

/** Dedicated judging CPU and the resources allocated to each VM. */
export function JudgeHardwareSpecs() {
  return (
    <aside
      className="zoj-judge-guide judge-hardware-specs"
      data-zoj-judge-section="hardware"
      data-zoj-judge-version="1.1.5"
      aria-label="현재 채점 장비와 실행 자원"
    >
      <dl>
        <div>
          <dt>채점 전용 CPU</dt>
          <dd>
            {infrastructure.host.cpu_model} × {infrastructure.host.cpu_sockets} · 전체 {infrastructure.host.physical_cores}코어 중 채점 전용{" "}
            {infrastructure.vm.allocated_physical_cores}코어 ·{" "}
            {(infrastructure.host.clock_policy.target_mhz / 1000).toFixed(1)}GHz 고정 · 부스트 해제
          </dd>
        </div>
        <div>
          <dt>채점 VM</dt>
          <dd>
            {infrastructure.vm.planned_count}대 · 각 물리 코어{" "}
            {infrastructure.vm.physical_host_cores_per_agent}개({infrastructure.vm.vcpus_per_agent}vCPU) ·{" "}
            {infrastructure.vm.memory_gib_per_agent}GiB
          </dd>
        </div>
      </dl>
      <p>
        풀이의 메모리 제한은 문제와 언어별 설정을 따릅니다.
      </p>
    </aside>
  );
}
