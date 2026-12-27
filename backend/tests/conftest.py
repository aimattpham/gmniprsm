"""Keep tests isolated from local credentials, databases, and external services."""
import atexit
import os
import socket
import tempfile
import urllib.request

import pytest

_sandbox = tempfile.TemporaryDirectory(prefix="gmni-pytest-")
atexit.register(_sandbox.cleanup)
os.environ["GMNI_DISABLE_DOTENV"] = "1"
os.environ["GMNI_DISABLE_LOCAL_POCKET_TTS"] = "1"
os.environ["GMNI_DATA_DIR"] = _sandbox.name
os.environ["GMNI_UPLOAD_DIR"] = _sandbox.name
os.environ["GMNI_CLOUD_ONLY"] = "1"
for _key in (
    "GMNI_ACCESS_PASSCODE", "GMNI_SESSION_SECRET", "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN", "GMNI_LLM_PRICES_USD_PER_MILLION",
):
    os.environ.pop(_key, None)


@pytest.fixture(autouse=True)
def isolated_runtime(monkeypatch, tmp_path):
    monkeypatch.setenv("GMNI_DATA_DIR", str(tmp_path))
    monkeypatch.setenv("GMNI_UPLOAD_DIR", str(tmp_path))
    monkeypatch.setattr("app.ai_engine.PROVIDER_CHAIN", [])
    def no_network(*args, **kwargs):
        raise AssertionError("Network access is forbidden in offline tests")
    monkeypatch.setattr(urllib.request, "urlopen", no_network)
    monkeypatch.setattr(socket.socket, "connect", no_network)
    from app.database import init_db
    init_db()
