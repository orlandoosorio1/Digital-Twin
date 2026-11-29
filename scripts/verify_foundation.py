"""Read-only checks for the M00 artifacts. Run from any working directory."""

from datetime import datetime
import json
import os
import re
import subprocess
import sys
import tomllib

from baseline import ROOT, load_plan


def check(ok, message):
    if not ok:
        raise ValueError(message)


TYPES = {"object": dict, "array": list, "string": str, "integer": int, "boolean": bool}


def check_schema(node, root):
    """Check every keyword in the JSON Schema subset used by this repository."""
    keys = {"$schema", "$defs", "$ref", "type", "title", "properties", "required",
            "additionalProperties", "format", "items", "minimum", "minLength", "enum", "const"}
    check(isinstance(node, dict) and not set(node) - keys, "Unsupported schema keyword")
    if "$ref" in node:
        check(set(node) == {"$ref"} and node["$ref"].startswith("#/$defs/") and
              node["$ref"][8:] in root.get("$defs", {}), "Unresolved local schema reference")
        return
    check(node.get("type") in TYPES, "Invalid schema type")
    check("format" not in node or node["format"] == "date-time", "Unknown format")
    check(set(node.get("required", [])) <= node.get("properties", {}).keys(), "Invalid required field")
    for key in ("properties", "$defs"):
        for child in node.get(key, {}).values():
            check_schema(child, root)
    if "items" in node:
        check_schema(node["items"], root)
    if isinstance(node.get("additionalProperties"), dict):
        check_schema(node["additionalProperties"], root)


def validate(value, node, schema, path):
    if "$ref" in node:
        validate(value, schema["$defs"][node["$ref"][8:]], schema, path)
        return
    check(type(value) is TYPES[node["type"]], f"{path}: expected {node['type']}")
    for key, valid in (("enum", lambda: value in node["enum"]),
                       ("const", lambda: value == node["const"]),
                       ("minimum", lambda: value >= node["minimum"]),
                       ("minLength", lambda: len(value) >= node["minLength"])):
        if key in node:
            check(valid(), f"{path}: violates {key}")
    if node.get("format") == "date-time":
        check(datetime.fromisoformat(value.replace("Z", "+00:00")).tzinfo is not None,
              f"{path}: timestamp needs UTC offset")
    if isinstance(value, dict):
        check(set(node.get("required", [])) <= value.keys(), f"{path}: missing required property")
        for key, child in value.items():
            rule = node.get("properties", {}).get(key, node.get("additionalProperties", True))
            check(rule is not False, f"{path}: unexpected property {key}")
            if isinstance(rule, dict):
                validate(child, rule, schema, f"{path}.{key}")
    if isinstance(value, list):
        for index, child in enumerate(value):
            validate(child, node["items"], schema, f"{path}[{index}]")


def load_schema(name):
    schema = json.loads((ROOT / "scripts/schemas" / f"{name}.schema.json").read_text(encoding="utf-8"))
    check(schema["$schema"] == "https://json-schema.org/draft/2020-12/schema", "Dialect mismatch")
    check_schema(schema, schema)
    return schema


def verify_registry():
    config = tomllib.loads((ROOT / ".codex/config.toml").read_text(encoding="utf-8"))
    check(config == {"agents": {"max_concurrent_threads_per_session": 3}}, "Review thread policy")
    roles = set("""product_requirements_analyst software_architect research_analyst
        enterprise_technology_analyst data_engineer knowledge_graph_engineer backend_engineer
        applied_ai_engineer frontend_engineer ui_ux_designer graphics_engineer devops_engineer
        qa_engineer ai_evaluation_engineer cybersecurity_risk_reviewer independent_code_reviewer""".split())
    files = sorted((ROOT / ".codex/agents").glob("*.toml"))
    check({p.stem for p in files} == roles, "Role roster differs from M00")
    for file in files:
        role = tomllib.loads(file.read_text(encoding="utf-8"))
        check(set(role) == {"name", "description", "developer_instructions", "model_reasoning_effort"}
              and role["name"] == file.stem and role["description"].strip(), f"Invalid {file.name}")
        check(role["model_reasoning_effort"] in {"low", "medium", "high"}, f"Effort in {file.name}")
        check("Escalate" in role["developer_instructions"] and
              "Technical Director" in role["developer_instructions"], f"Boundaries in {file.name}")


def verify_documents():
    # Check worktree files too, even before the first commit or index entry exists.
    sources = [ROOT / name for name in ("AGENTS.md", "README.md", ".gitignore", ".gitattributes")]
    for folder in ("docs", ".codex", "scripts", "tracking"):
        sources.extend(p for p in (ROOT / folder).rglob("*") if p.is_file()
                       and "__pycache__" not in p.parts and p.suffix not in {".lock", ".tmp", ".pyc"})
    for file in sources:
        contents = file.read_text(encoding="utf-8")
        for line in contents.splitlines():
            check(line == line.rstrip(), f"Trailing whitespace in {file.relative_to(ROOT)}")
        if file.suffix == ".json":
            json.loads(contents)
        if file.suffix == ".toml":
            tomllib.loads(contents)
        if file.suffix == ".md":
            for target in re.findall(r"\[[^\]\n]+\]\(([^()\s]+)\)", contents):
                if target.startswith(("https://", "http://", "#")):
                    continue
                check((file.parent / target.split("#")[0]).is_file(), f"Broken link in {file.name}: {target}")
        markers = (r"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----",
                   r"\bsk-(?:proj-)?[A-Za-z0-9_-]{28,}", r"\bgh[pousr]_[A-Za-z0-9]{30,}")
        check(not any(re.search(p, contents) for p in markers), f"Potential credential in {file.name}")
    print(f"Validated {len(sources)} workspace text files, relative links, whitespace and credential markers.")


def main():
    groups = load_plan()
    check([len(g) for g in groups.values()] == [5, 5, 4, 6, 4, 4], "Milestone boundaries changed")
    attrs = subprocess.check_output(["git", "check-attr", "eol", "--", "docs/enterprise-twin-build-plan.md"],
                                    cwd=ROOT, text=True).strip()
    check(attrs.endswith(": eol: lf"), "Windows checkout must preserve LF baseline bytes")
    if os.name == "nt":
        failure = subprocess.run([str(ROOT / "scripts/python.cmd"), "-c", "raise SystemExit(7)"],
                                 cwd=ROOT, capture_output=True)
        check(failure.returncode == 7, "Python launcher must preserve the child's nonzero exit status")
    verify_registry()
    state_schema, event_schema = (load_schema(name) for name in ("state", "event"))
    tracking = ROOT / "tracking"
    snapshot = json.loads((tracking / "workflow-state.json").read_text(encoding="utf-8"))
    validate(snapshot, state_schema, state_schema, "snapshot")
    for line in (tracking / "activity.jsonl").read_text(encoding="utf-8").splitlines():
        validate(json.loads(line), event_schema, event_schema, "event")
    verify_documents()
    print("Verified baseline digest, 28 tasks, 12 verification IDs, 16 roles and tracking schemas.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, KeyError, ValueError, TypeError) as exc:
        sys.exit(str(exc))
