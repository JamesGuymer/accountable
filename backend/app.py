from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from backend.crm import activities, contacts, dashboard, deals, organizations
from backend.db import current_time, database_path, open_engine
from backend.seed import prepare


def create_app() -> FastAPI:
    app = FastAPI(title="Accountable")
    app.state.engine = open_engine(database_path())
    prepare(app.state.engine, current_time())

    @app.exception_handler(IntegrityError)
    def broken_link(request: Request, error: IntegrityError) -> JSONResponse:
        return JSONResponse({"detail": "A linked record no longer exists."}, status_code=422)

    for part in (organizations, contacts, deals, activities, dashboard):
        app.include_router(part.router, prefix="/api")

    return app
