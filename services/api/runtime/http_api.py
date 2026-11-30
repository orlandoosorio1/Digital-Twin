"""Local HTTP entry point for the conferencing renewal case."""

from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from neo4j import GraphDatabase

from . import evidence, impact, scenarios, snapshot, topology, workforce, worklist


@asynccontextmanager
async def lifespan(app: FastAPI):
    with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
        app.state.driver = driver
        yield


app = FastAPI(title="Enterprise portfolio API", version="1.0.0", lifespan=lifespan)
for routes in (snapshot.router, scenarios.router, evidence.router, topology.router,
               worklist.router, workforce.router, impact.router):
    app.include_router(routes, prefix="/api/v1")
