"""Shared HTTP dependencies for the local portfolio API."""

from collections.abc import Iterator
import os
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Path as PathParameter, Request
from neo4j import Session


def database_session(request: Request) -> Iterator[Session]:
    with request.app.state.driver.session(database=os.environ.get("NEO4J_DATABASE", "neo4j")) as session:
        yield session


def source_root() -> Path:
    return Path(os.environ.get("FIXTURES_ROOT", "/fixtures"))


SessionDep = Annotated[Session, Depends(database_session)]
DatasetId = Annotated[str, PathParameter(pattern="^[0-9a-f]{64}$")]
