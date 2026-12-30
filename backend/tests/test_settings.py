import pytest

from backend.settings import Settings, read_settings

ALL = {
    "DATABASE_URL": "postgresql://team@pooler.example:5432/postgres",
    "SUPABASE_URL": "https://project.supabase.example",
    "SUPABASE_PUBLISHABLE_KEY": "made-up-publishable",
}


def test_with_all_three_there_are_settings():
    assert read_settings(ALL) == Settings(
        database_url="postgresql://team@pooler.example:5432/postgres",
        supabase_url="https://project.supabase.example",
        supabase_publishable_key="made-up-publishable",
        render_hostname=None,
    )


def test_a_slash_after_the_projects_address_is_left_out():
    """Supabase's dashboard gives the address with and without one, and the tokens' issuer has none before /auth."""
    assert (
        read_settings(ALL | {"SUPABASE_URL": "https://project.supabase.example/"}).supabase_url == ALL["SUPABASE_URL"]
    )


def test_on_render_the_services_own_host_name_is_read_too():
    on_render = read_settings(ALL | {"RENDER_EXTERNAL_HOSTNAME": "accountable.onrender.com"})
    assert on_render.render_hostname == "accountable.onrender.com"


@pytest.mark.parametrize(
    "missing",
    [
        ["DATABASE_URL"],
        ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"],
        ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"],
    ],
    ids=" and ".join,
)
def test_without_some_the_app_stops_with_a_message_that_names_each_missing_one(missing: list[str]):
    given = {name: value for name, value in ALL.items() if name not in missing}
    with pytest.raises(SystemExit) as stopped:
        read_settings(given | {missing[0]: "  "})
    message = str(stopped.value)
    assert [name for name in ALL if name in message] == missing
