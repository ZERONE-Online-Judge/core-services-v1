import { judgeInfrastructure as infrastructure } from "../data/judgeInfrastructure.js";

/** Host inventory is distinct from the VM, container and per-test limits. */
export function JudgeHardwareSpecs() {
  return (
    <aside
      className="zoj-judge-guide judge-hardware-specs"
      data-zoj-judge-section="hardware"
      data-zoj-judge-version="1.1.1"
      aria-label="현재 채점 장비와 실행 자원"
    >
      <dl>
        <div>
          <dt>호스트</dt>
          <dd>
            {infrastructure.host.cpu_model} × {infrastructure.host.cpu_sockets}{" "}
            · {infrastructure.host.physical_cores}물리 코어 /{" "}
            {infrastructure.host.logical_threads}스레드 ·{" "}
            {infrastructure.host.memory_capacity_gb}GiB ECC
          </dd>
        </div>
        <div>
          <dt>채점 전용 CPU</dt>
          <dd>
            {(infrastructure.host.clock_policy.target_mhz / 1000).toFixed(1)}GHz
            고정 · 부스트 해제
          </dd>
        </div>
        <div>
          <dt>채점 VM</dt>
          <dd>
            {infrastructure.vm.planned_count}대 · 각각 물리 코어{" "}
            {infrastructure.vm.physical_host_cores_per_agent}개와 SMT 형제
            스레드를 포함한 {infrastructure.vm.vcpus_per_agent}vCPU ·{" "}
            {infrastructure.vm.memory_gib_per_agent}GiB
          </dd>
        </div>
        <div>
          <dt>단일 실측 부모</dt>
          <dd>
            부모 컨테이너{" "}
            {infrastructure.measurement_configuration.parent_cpus}CPU ·{" "}
            {infrastructure.measurement_configuration.parent_memory_gib}GiB /
            테스트 하나당 논리 CPU 1개
          </dd>
        </div>
      </dl>
      <p>
        호스트·VM 전체 자원이 풀이 하나에 할당되지는 않아요. 풀이의 메모리
        제한은 문제와 언어별 설정을 따릅니다.
      </p>
    </aside>
  );
}
