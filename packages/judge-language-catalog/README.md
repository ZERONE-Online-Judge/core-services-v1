# ZOJ judge language catalog

`catalog.json` is the source of truth for the active programming languages.
Run `python3 tools/generate.py --workspace /data/project/zerone_online_judge`
to generate the identical Python and TypeScript adapters used by independent
services. Use `--check` to verify adapters without changing them.

Catalog ID and digest are persisted before dispatch. An agent advertises the
catalog capability only after validating its installed toolchains. A matching
language string alone does not identify a runtime. Existing Contest and Problems
submissions without this catalog are immutable historical records.

BOJ sources: https://help.acmicpc.net/language/info and
https://help.acmicpc.net/judge/time-and-memory, checked 2026-12-05.
The explicit additional options are C17, CPython 3.11/3.14, Java 17/21/25,
and Kotlin 2.4. Other exceptions are Kotlin 1.9's public OpenJDK 8,
and ZOJ's dynamic JVM heap budget. Existing benchmark results retain their
original runtime identities and cannot be relabelled as this catalog.

Configuration migration preserves explicit whitelists and resource overrides.
It maps Editor `python3` to `python311`. C17 and Java 17 remain distinct
active options with their own runtime profiles. `python313` remains Python 3.13.1 and is never aliased to 3.11.
Historical submission language strings and immutable Editor revisions are
never rewritten by this adapter.
