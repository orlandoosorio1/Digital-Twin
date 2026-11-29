"""Apply ordered, checksum-bound Neo4j schema migrations before importing a dataset."""

import argparse
import hashlib
import json
import os
import re
from pathlib import Path

from neo4j import GraphDatabase


def _catalog(directory):
    entries = []
    for path in sorted(Path(directory).glob("*.cypher")):
        match = re.fullmatch(r"(\d{3})_([a-z0-9_]+)\.cypher", path.name)
        if not match or int(match[1]) != len(entries) + 1:
            raise ValueError(f"Expected consecutive NNN_name.cypher migration: {path.name}")
        content = path.read_bytes()
        statements = [s.strip() for s in content.decode("utf-8").split(";") if s.strip()]
        # Schema and data use different transactions. Each DDL must be safe to replay
        # if the process stops after applying a statement and before marking completion.
        if not statements or any(not re.match(
            r"CREATE\s+(CONSTRAINT|INDEX)\s+[a-z_][a-z_0-9]*\s+IF\s+NOT\s+EXISTS\b",
            s, re.IGNORECASE) for s in statements):
            raise ValueError(f"{path.name}: expected replayable CREATE ... IF NOT EXISTS statements")
        entries.append((path.name, hashlib.sha256(content).hexdigest(), statements))
    if not entries:
        raise ValueError(f"No migrations in {directory}")
    return entries


def apply_migrations(driver, database, directory):
    entries = _catalog(directory)
    with driver.session(database=database) as session:
        session.run("CREATE CONSTRAINT migration_version IF NOT EXISTS "
                    "FOR (m:SchemaMigration) REQUIRE m.version IS UNIQUE").consume()
        ledger = session.run("MATCH (m:SchemaMigration) RETURN m ORDER BY m.version").value()
        for version, record in enumerate(ledger, 1):
            if (version > len(entries) or record["version"] != version or
                    (record["filename"], record["sha256"]) != entries[version-1][:2]):
                raise ValueError(f"Migration history mismatch at version {version}")
        for version, (filename, digest, statements) in enumerate(entries, 1):
            row = session.run(
                "MERGE (m:SchemaMigration {version: $version}) "
                "ON CREATE SET m.filename=$filename, m.sha256=$digest, m.status='pending' "
                "RETURN m.filename AS filename, m.sha256 AS digest, m.status AS status",
                version=version, filename=filename, digest=digest).single(strict=True)
            if (row["filename"], row["digest"]) != (filename, digest):
                raise ValueError(f"{filename}: checksum or migration name has changed")
            if row["status"] == "applied":
                continue
            if row["status"] != "pending":
                raise ValueError(f"{filename}: unknown migration state {row['status']!r}")
            for statement in statements:
                session.run(statement).consume()
            session.run("MATCH (m:SchemaMigration {version:$version, sha256:$digest}) "
                        "SET m.status='applied', m.appliedAt=coalesce(m.appliedAt,datetime())",
                        version=version, digest=digest).consume()
        session.run("CALL db.awaitIndexes(60)").consume()
    return list(range(1, len(entries)+1))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dir", type=Path, default=Path("/migrations"))
    args = parser.parse_args()
    with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
        versions = apply_migrations(driver, os.environ.get("NEO4J_DATABASE", "neo4j"), args.dir)
    print(json.dumps({"migrations": versions}))


if __name__ == "__main__":
    main()
