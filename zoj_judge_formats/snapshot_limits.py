"""Shared size budgets for packages that become judge snapshots."""

MAX_CONTENT = 512 * 1024**2
MAX_DATA_FILE = 128 * 1024**2
MAX_SOURCE = 1024**2
MAX_MANIFEST = 2 * 1024**2
MAX_ENTRIES = 2102

# Problems writes stored ZIP entries named blobs/<64-character digest>.
# At most 2102 local/central headers need less than 1 MiB. Reserve this in
# addition to the source and manifest so each execution batch fits on wire.
ZIP_OVERHEAD_BUDGET = 1024**2
MAX_SNAPSHOT_WORKLOAD = MAX_CONTENT - MAX_SOURCE - MAX_MANIFEST - ZIP_OVERHEAD_BUDGET
