"""Language limits: explicit value, disabled correction, then automatic policy."""
from .catalog import TIME, MEMORY, MIGRATION_MAP, effective_limits

EDITOR_LANGUAGES = MIGRATION_MAP


def exported_limits(limits):
    return {EDITOR_LANGUAGES.get(language, language): dict(value) for language, value in (limits or {}).items()}


def agent_problem(problem):
    # Existing agents already honor explicit values. Resolve the new checkbox
    # before dispatch so mixed-version fleets cannot silently re-enable it.
    limits = {}
    for language, value in (problem.get("language_resource_limits") or {}).items():
        value = value.model_dump(exclude_none=True) if hasattr(value, "model_dump") else dict(value)
        if value.get("disable_auto_adjustment") is True:
            value = effective_limits(problem["time_limit_ms"], problem["memory_limit_mb"], language, value)
        else:
            value.pop("disable_auto_adjustment", None)
        limits[language] = value
    return {**problem, "language_resource_limits": limits}
