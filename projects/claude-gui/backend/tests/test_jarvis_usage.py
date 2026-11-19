import asyncio
from types import SimpleNamespace

from app.services import jarvis as jarvis_module
from app.services import ollama_client as oc
from app.services.jarvis import JarvisService
from app.usage import db
from app.usage.recording import record_jarvis


class _FakeStream:
    def __init__(self, tokens, boom=False):
        self.tokens = tokens
        self.boom = boom

    async def __call__(self, **_kwargs):
        for t in self.tokens:
            yield t
        if self.boom:
            raise oc.OllamaError("Ollama connection lost: x")


def _request(text="hi"):
    return SimpleNamespace(message=text, model="qwen3:8b", context_size=8192,
                           conversation_id=None)


def test_done_chunk_counts_are_recorded(monkeypatch, tmp_path):
    path = tmp_path / "usage.db"
    monkeypatch.setattr(db, "DB_PATH", path)
    tokens = [
        oc._StreamToken(content="Hel"),
        oc._StreamToken(content="lo"),
        oc._StreamToken(done=True, prompt_eval_count=42, eval_count=7,
                        eval_duration_ns=350_000_000),
    ]
    fake = SimpleNamespace(chat_stream=_FakeStream(tokens))
    monkeypatch.setattr(jarvis_module.ollama_client_module, "ollama_client", fake)

    svc = JarvisService()
    text, _state, _thinking = asyncio.run(svc.chat(_request()))
    assert text == "Hello"
    rows = db.connect(path).execute(
        "SELECT model, prompt_tokens, output_tokens, eval_ms FROM jarvis_replies").fetchall()
    assert len(rows) == 1
    model, prompt_tokens, output_tokens, eval_ms = rows[0]
    assert (model, prompt_tokens, output_tokens) == ("qwen3:8b", 42, 7)
    assert abs(eval_ms - 350.0) < 1e-6


def test_failed_reply_records_nothing(monkeypatch, tmp_path):
    path = tmp_path / "usage.db"
    monkeypatch.setattr(db, "DB_PATH", path)
    fake = SimpleNamespace(chat_stream=_FakeStream([oc._StreamToken(content="x")], boom=True))
    monkeypatch.setattr(jarvis_module.ollama_client_module, "ollama_client", fake)

    svc = JarvisService()
    try:
        asyncio.run(svc.chat(_request()))
    except oc.OllamaError:
        pass
    else:  # pragma: no cover
        raise AssertionError("expected OllamaError")
    assert db.connect(path).execute("SELECT COUNT(*) FROM jarvis_replies").fetchone()[0] == 0


def test_record_jarvis_never_raises(monkeypatch):
    def boom(*_a, **_k):
        raise OSError("locked")
    monkeypatch.setattr(db, "record_jarvis_reply", boom)
    assert record_jarvis("m", 1, 2, 3) is False


def test_chat_stream_parses_done_counts(monkeypatch):
    lines = [
        '{"response":"a","done":false}',
        '{"response":"","done":true,"prompt_eval_count":11,"eval_count":3,"eval_duration":2000000}',
    ]

    class Resp:
        status_code = 200

        async def aiter_lines(self):
            for line in lines:
                yield line

    class Ctx:
        async def __aenter__(self):
            return Resp()

        async def __aexit__(self, *a):
            return False

    class Client:
        is_closed = False

        def stream(self, *_a, **_k):
            return Ctx()

    client = oc._OllamaClient()
    client._client = Client()

    async def collect():
        return [t async for t in client.chat_stream("m", [{"role": "user", "content": "x"}], 2048)]

    tokens = asyncio.run(collect())
    done = tokens[-1]
    assert done.done and done.prompt_eval_count == 11 and done.eval_count == 3
    assert done.eval_duration_ns == 2_000_000
    assert tokens[0].prompt_eval_count == 0
