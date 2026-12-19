# Core checker compiler

Install on the Core Docker host after the judge volume exists. Import
the same verified toolchain image used by the judge fleet. Run
`bash tools/core_compiler/install.sh` as the deployment operator.
The script checks the image ID before building the isolated compiler.
Recheck the ID and package compatibility on toolchain changes.

Enable `JUDGE_PREPARED_ARTIFACTS_ENABLED=true` and
`JUDGE_CORE_CHECKER_SLOTS=8` in the Core deployment environment.
Recreate the judge service and check a build and a cache hit. Zero slots
preserves compatibility with older installations. Dedicated mode excludes
checker jobs from agent leases, including during a broker outage.

The trusted broker uses Docker to start one disposable container per build.
Only the Unix socket subdirectory is shared with the scheduler. The build
container has no network, host mounts, Docker socket or database access.
Its writable storage is temporary. Each build is limited to one CPU and
3 GiB. The scheduler validates the archive before publishing it.

Core runs two separate workers for bundle preparation. The legacy Contest
distribution flag prioritizes Core preparation. Agents fetch assigned
bundles on demand and reuse matching local copies.
