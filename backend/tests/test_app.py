import pytest
from fastapi.testclient import TestClient


@pytest.mark.parametrize("host", ["localhost:8000", "127.0.0.1:8000"])
def test_requests_to_this_computer_are_answered(client: TestClient, host: str):
    assert client.get("/api/contacts", headers={"host": host}).status_code == 200


def test_requests_addressed_to_another_host_are_refused(client: TestClient):
    """A website can point its own name at this computer, and would then read the data as if it were its own."""
    assert client.get("/api/contacts", headers={"host": "evil.example"}).status_code == 400
