"""Publish a verified source snapshot atomically to the configured graph."""

import argparse
from collections import defaultdict
import json
import os
from pathlib import Path

from neo4j import GraphDatabase

from .migrate import apply_migrations
from .models import Snapshot
from .sources import load_snapshot


def write_snapshot(tx, snapshot: Snapshot) -> dict:
    """Write within the caller's transaction; a raised exception rolls back the seed."""
    snapshot.validate()
    metadata = next(node for node in snapshot.nodes if node.label == "Dataset")
    # MERGE on the unique Dataset.ds key serializes concurrent claims. Other readers
    # see this metadata and the domain records together only after commit.
    claim = tx.run(
        "MERGE (d:Dataset {ds: $ds}) "
        "ON CREATE SET d:Entity, d.id = $id, d += $properties, "
        "d.seedNodeCount = $nodes, d.seedRelationshipCount = $relationships "
        "RETURN d.id AS id, d.seedNodeCount AS nodes, d.seedRelationshipCount AS relationships, "
        "d.manifestSha256 AS manifestHash",
        ds=snapshot.ds, id=metadata.id, properties=metadata.properties,
        nodes=len(snapshot.nodes), relationships=len(snapshot.edges),
    )
    row = claim.single(strict=True)
    created = claim.consume().counters.nodes_created == 1
    if row["manifestHash"] != metadata.properties["manifestSha256"]:
        raise ValueError(f"{snapshot.ds}: published manifest bytes disagree with input")
    if (row["id"], row["nodes"], row["relationships"]) != (
        metadata.id, len(snapshot.nodes), len(snapshot.edges)
    ):
        raise ValueError(f"{snapshot.ds}: published snapshot metadata disagrees with input")

    result = dict(ds=snapshot.ds, created=created, nodes=row["nodes"],
                  relationships=row["relationships"])
    if not created:
        return result

    if metadata.properties["schemaVersion"] == 2:
        verify_historical_hosts(tx, snapshot)

    # Snapshot.validate() restricts labels and edge types to the schema vocabulary.
    # Source IDs, dates, excerpts and other property values stay in parameters.
    nodes_by_label = defaultdict(list)
    for node in snapshot.nodes:
        if node.label != "Dataset":
            nodes_by_label[node.label].append({"id": node.id, "properties": node.properties})
    for label, rows in nodes_by_label.items():
        tx.run(
            f"UNWIND $rows AS row CREATE (n:Entity:{label} {{ds: $ds, id: row.id}}) "
            "SET n += row.properties",
            ds=snapshot.ds, rows=rows,
        ).consume()

    edges_by_type = defaultdict(list)
    for edge in snapshot.edges:
        edges_by_type[edge.type].append({"start": edge.start, "end": edge.end})
    for relationship, rows in edges_by_type.items():
        summary = tx.run(
            "UNWIND $rows AS row "
            "MATCH (source:Entity {ds: $ds, id: row.start}) "
            "MATCH (target:Entity {ds: $ds, id: row.end}) "
            f"CREATE (source)-[:{relationship}]->(target)",
            ds=snapshot.ds, rows=rows,
        ).consume()
        if summary.counters.relationships_created != len(rows):
            raise ValueError(f"{snapshot.ds}: missing endpoint when publishing {relationship}")
    return result


def verify_historical_hosts(tx, snapshot):
    """Resolve every external seat reference against the immutable historical register."""
    names = {node.id: node.properties["displayName"] for node in snapshot.nodes if node.label == "Person"}
    rows = [dict(ds=n.properties["historicalDataset"], seat=n.properties["historicalSeatId"],
                 person=n.properties["historicalPersonId"], name=names[n.properties["historicalPersonId"]])
            for n in snapshot.nodes if n.label == "HostSeat"]
    result = tx.run("""
        MATCH (d:Dataset {ds:$historical, alias:'renewal-v1', schemaVersion:1})
        MATCH (a:Application {ds:d.ds,id:'app:meet'})<-[:LICENSES]-(s:Assignment {ds:d.ds,sku:'MEET-NAMED-HOST'})
        WITH d, count(s) AS purchased
        UNWIND $rows AS row
        MATCH (a:Application {ds:d.ds,id:'app:meet'})<-[:LICENSES]-(s:Assignment {ds:d.ds,id:row.seat,sku:'MEET-NAMED-HOST'})
              -[:HELD_BY]->(:Person {ds:d.ds,id:row.person,displayName:row.name})
        RETURN purchased,count(s) AS matched
        """, historical=rows[0]["ds"], rows=rows).single()
    if result is None or result["purchased"] != len(rows) or result["matched"] != len(rows):
        raise ValueError("Host seats must map exactly to the published renewal-v1 people and paid assignments")


def publish_snapshot(driver, database: str, snapshot: Snapshot) -> dict:
    """Atomically publish a snapshot after its schema migrations have been applied."""
    with driver.session(database=database) as session:
        return session.execute_write(write_snapshot, snapshot)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture_directories", type=Path, nargs="*", default=[Path("/fixtures/renewal-v1")])
    parser.add_argument("--migrations", type=Path, default=Path("/migrations"))
    args = parser.parse_args()
    snapshots = [load_snapshot(directory) for directory in args.fixture_directories]
    database = os.environ.get("NEO4J_DATABASE", "neo4j")
    with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
        apply_migrations(driver, database, args.migrations)
        for snapshot in snapshots:
            result = publish_snapshot(driver, database, snapshot)
            print(json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
