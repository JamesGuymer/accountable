"""Creates the API. There are two ways to run it, and the command chooses: no setting turns one into the other."""

import json
import os
from collections.abc import Callable
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import Engine
from sqlalchemy.exc import IntegrityError

from backend import auth, local_auth
from backend.auth import Person, signed_in, supabase_keys, token_check
from backend.crm import activities, contacts, dashboard, deals, organizations, search
from backend.db import current_time, database_path, open_engine, open_postgres
from backend.seed import prepare
from backend.settings import Settings, read_settings

THIS_COMPUTER = ["localhost", "127.0.0.1"]
BUILT_FRONTEND = Path(__file__).parents[1] / "frontend" / "dist"


def api_app(engine: Engine, check_token: Callable[[str], Person], hosts: list[str]) -> FastAPI:
    """What both ways share: the API on a database that is up to date, for requests with a token."""
    app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.engine = engine
    app.state.check_token = check_token
    prepare(engine, current_time())
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)

    @app.exception_handler(IntegrityError)
    def broken_link(request: Request, error: IntegrityError) -> JSONResponse:
        return JSONResponse({"detail": "A linked record no longer exists."}, status_code=422)

    # The check is on everything under /api, so a route added later can't be left without it.
    api = APIRouter(prefix="/api", dependencies=[Depends(signed_in)])
    for part in (auth, organizations, contacts, deals, activities, dashboard, search):
        api.include_router(part.router)
    app.include_router(api)
    return app


def create_app() -> FastAPI:
    """The local copy: a SQLite file on this computer, and a stand-in for Supabase's sign-in."""
    app = api_app(open_engine(database_path()), token_check(local_auth.keys, local_auth.ISSUER), THIS_COMPUTER)
    app.include_router(local_auth.router)
    return app


def page_with_settings(page: Path, settings: Settings) -> str:
    """The page, with the Supabase URL and publishable key written into it, so the built files hold neither."""
    for_the_browser = {
        "supabaseUrl": settings.supabase_url,
        "supabasePublishableKey": settings.supabase_publishable_key,
    }
    # Written as JSON. No "<" is left in it, so nothing in a setting can end the script.
    written = json.dumps(for_the_browser).replace("<", "\\u003c")
    return page.read_text().replace("<head>", f"<head><script>window.accountable = {written}</script>", 1)


def serve_frontend(app: FastAPI, dist: Path, settings: Settings) -> None:
    """Serves the built files, and the page at every other address outside /api, so a refresh works on any page."""
    page = page_with_settings(dist / "index.html", settings)
    app.mount("/assets", StaticFiles(directory=dist / "assets"))

    @app.get("/{address:path}", response_class=HTMLResponse)
    def frontend(address: str) -> str:
        if address == "api" or address.startswith("api/"):
            raise HTTPException(404)
        return page


def shared_app(engine: Engine, settings: Settings, dist: Path) -> FastAPI:
    """The shared app on any database, which lets the tests build it on SQLite."""
    check_token = token_check(supabase_keys(settings.supabase_url), f"{settings.supabase_url}/auth/v1")
    hosts = [*THIS_COMPUTER, *filter(None, [settings.render_hostname])]
    app = api_app(engine, check_token, hosts)
    serve_frontend(app, dist, settings)
    return app


def create_shared_app() -> FastAPI:
    """The shared app: Postgres and sign-in on Supabase, and the built frontend. It stops without its settings."""
    settings = read_settings(os.environ)
    return shared_app(open_postgres(settings.database_url), settings, BUILT_FRONTEND)
