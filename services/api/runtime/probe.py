"""Prove a Python driver can execute a query against the running graph."""

import json
import os
import platform
from importlib.metadata import version

from neo4j import GraphDatabase


def main() -> None:
    uri = os.environ["NEO4J_URI"]
    database = os.environ.get("NEO4J_DATABASE", "neo4j")
    with GraphDatabase.driver(uri, auth=None, connection_timeout=10) as driver:
        with driver.session(database=database) as session:
            answer = session.run("RETURN 1 AS ready").single(strict=True)["ready"]
            if answer != 1:
                raise RuntimeError(f"Unexpected readiness result: {answer!r}")
            component = session.run(
                "CALL dbms.components() YIELD versions, edition "
                "RETURN versions[0] AS version, edition"
            ).single(strict=True)
    print(json.dumps({
        "database": database,
        "driver": version("neo4j"),
        "edition": component["edition"],
        "python": platform.python_version(),
        "ready": answer,
        "server": component["version"],
    }, sort_keys=True))


if __name__ == "__main__":
    main()
