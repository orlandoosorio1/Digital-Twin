"""Verify both published releases and reproduce each twice in clean Python processes."""

import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]
RELEASES = {1: ROOT / "data/2026-12-31", 2: ROOT / "data/2026-12-31-r2"}


def run(*args, seed="1"):
    subprocess.run([sys.executable, "-B", *args], cwd=ROOT, check=True,
                   env={**os.environ, "PYTHONHASHSEED": seed, "PYTHONUTF8": "1"})


def inventory(directory):
    return {p.relative_to(directory).as_posix(): p.read_bytes()
            for p in directory.rglob("*") if p.is_file()}


def main():
    run("-m", "unittest", "discover", "-s", "tests", "-v")
    counts = {}
    with TemporaryDirectory(prefix="consulting-replay-") as temp:
        for release, directory in RELEASES.items():
            run("scripts/generate.py", "--release", str(release), "--check")
            published = inventory(directory)
            counts[release] = len(published)
            for seed in ("17", "203"):
                destination = Path(temp) / f"release-{release}-build-{seed}"
                run("scripts/generate.py", "--release", str(release), "--output", str(destination), seed=seed)
                rebuilt = inventory(destination)
                if rebuilt != published:
                    changed = [p for p in sorted(rebuilt.keys() | published.keys()) if rebuilt.get(p) != published.get(p)]
                    raise SystemExit(f"Release {release} reproducibility failure: " + ", ".join(changed))
        report = Path(temp) / "verification.md"
        run("tests/review.py", "--output", str(report))
        if report.read_bytes() != (ROOT / "docs/verification.md").read_bytes():
            raise SystemExit("Named review is stale. Regenerate it with tests/review.py.")
    print(f"PASS: two independent builds reproduced all {counts[1]} release 1 files and all {counts[2]} "
          "release 2 files; named review and scenario answer key matched.")


if __name__ == "__main__":
    main()
