"""Local HTTP entry point for the conferencing renewal case."""

from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from neo4j import GraphDatabase

from . import evidence, scenarios, topology, worklist


@asynccontextmanager
async def lifespan(app: FastAPI):
    with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
        app.state.driver = driver
        yield


app = FastAPI(title="Conferencing renewal API", version="1.0.0", lifespan=lifespan)
for routes in (scenarios.router, evidence.router, topology.router, worklist.router):
    app.include_router(routes, prefix="/api/v1")
