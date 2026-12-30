"""The shared app's settings. They come from the environment, and nothing here reads a file."""

from collections.abc import Mapping
from dataclasses import dataclass

NEEDED = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")


@dataclass(frozen=True)
class Settings:
    """`render_hostname` is the service's own address, which only Render sets."""

    database_url: str
    supabase_url: str
    supabase_publishable_key: str
    render_hostname: str | None


def read_settings(environ: Mapping[str, str]) -> Settings:
    """The three settings, or a stop that names every one that's missing."""
    given = {name: environ.get(name, "").strip() for name in NEEDED}
    missing = [name for name, value in given.items() if not value]
    if missing:
        raise SystemExit(f"Accountable can't start without {' and '.join(missing)}. Set them in .env, or in Render.")
    return Settings(
        database_url=given["DATABASE_URL"],
        supabase_url=given["SUPABASE_URL"].rstrip("/"),
        supabase_publishable_key=given["SUPABASE_PUBLISHABLE_KEY"],
        render_hostname=environ.get("RENDER_EXTERNAL_HOSTNAME") or None,
    )
