"""Run a real HTTP server against source packs and a disposable Compose graph."""

from contextlib import contextmanager, ExitStack
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
import unittest
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4

from neo4j import GraphDatabase
from runtime.migrate import apply_migrations
from runtime.seed import publish_snapshot
from runtime.sources import load_snapshot

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from decision.decision_cases import missing_price, revise_clause
from integration.test_seed import FIXTURE, ORACLE, read_manifest, reseal


@contextmanager
def api_server(root, *, changed_version=False):
    # Bind once and pass the actual socket to the child so concurrent jobs cannot take the port.
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        listener.listen()
        port = listener.getsockname()[1]
        fd = listener.fileno()
        code = "import uvicorn\n"
        if changed_version:
            code += "from runtime import scenarios\nscenarios.ENGINE_VERSION = 'qa-future-engine'\n"
        code += f"uvicorn.run('runtime.http_api:app', fd={fd}, log_level='error')"
        process = subprocess.Popen([sys.executable, "-c", code], pass_fds=(fd,),
                                   env={**os.environ, "FIXTURES_ROOT": str(root)})
    base = f"http://127.0.0.1:{port}"
    try:
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            if process.poll() is not None:
                raise RuntimeError(f"Test API exited during startup ({process.returncode})")
            try:
                with urlopen(base + "/openapi.json", timeout=2) as response:
                    if response.status == 200:
                        break
            except (OSError, URLError):
                time.sleep(0.1)
        else:
            raise RuntimeError("Test API startup timed out")
        yield base
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


class ApiFixture(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        resources = ExitStack()
        cls.addClassCleanup(resources.close)
        cls.root = Path(resources.enter_context(TemporaryDirectory()))
        cls.oracle = json.loads(ORACLE.read_bytes())
        cls.driver = resources.enter_context(GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None))
        cls.database = os.environ.get("NEO4J_DATABASE", "neo4j")
        apply_migrations(cls.driver, cls.database, Path("/migrations"))

        cls.original = shutil.copytree(FIXTURE, cls.root / "renewal-v1")
        source = load_snapshot(cls.original)
        if source.ds != cls.oracle["source"]["datasetSha256"]:
            raise AssertionError("Original source pack differs from frozen business oracle")
        publish_snapshot(cls.driver, cls.database, source)
        cls.ds = source.ds

        # Give this run a unique source digest for the simultaneous first-POST test.
        cls.alias = "qa-" + uuid4().hex
        cls.variant = shutil.copytree(FIXTURE, cls.root / cls.alias)
        missing_price(cls.variant)
        def expire_dependency(text):
            start, dependency = text.split("## §3", 1)
            return start + "## §3" + dependency.replace("2027-01-01", "2026-01-01").replace("2028-01-01", "2027-01-01")
        revise_clause(cls.variant, "training-runbook.md", expire_dependency)
        manifest = read_manifest(cls.variant)
        manifest["alias"] = cls.alias
        agreement = next(doc for doc in manifest["documents"] if doc["id"] == "doc:agreement")
        agreement.update(id="doc:revised-agreement", revision="qa-revision")
        reseal(cls.variant, manifest)
        variant = load_snapshot(cls.variant)
        publish_snapshot(cls.driver, cls.database, variant)
        cls.other_ds = variant.ds
        cls.base = resources.enter_context(api_server(cls.root))

    def fetch(self, path, *, body=None, expected=200, raw=False, base=None):
        request = Request((base or self.base) + path, headers={"Content-Type": "application/json"},
                          data=None if body is None else json.dumps(body).encode())
        try:
            response = urlopen(request, timeout=60)
        except HTTPError as error:
            response = error
        with response:
            content = response.read()
            self.assertEqual(response.status, expected, content[:1000])
            return content if raw else json.loads(content)

    def dataset(self, ds=None):
        return "/api/v1/datasets/" + (ds or self.ds)

    def create(self, seats=126, floor=None, *, ds=None, base=None):
        inventory = self.oracle["inventory"]
        body = dict(contractId=inventory["contractId"], windowId=inventory["windowId"],
                    requestedSeats=seats, minimumOverride=floor)
        return self.fetch(self.dataset(ds) + "/scenarios", body=body, base=base)
