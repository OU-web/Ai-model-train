"""Gateway status against real local sockets and a local HTTP server (no internet)."""
import json
import socket
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from app.usage import gateway


@pytest.fixture
def http_server():
    """Local HTTP server. Path /ok returns totals, /401 is unauthorised, /bad is not JSON."""
    seen = {}

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            seen["path"] = self.path
            seen["auth"] = self.headers.get("Authorization")
            if self.path.startswith("/api/analytics/summary") and self.server.mode == "ok":
                body = json.dumps({"totals": {"requests": 12, "input_tokens": 3000,
                                              "output_tokens": 900, "label": "x"}}).encode()
                self._send(200, body)
            elif self.server.mode == "401":
                self._send(401, b'{"error":{"message":"Authentication required"}}')
            elif self.server.mode == "404":
                self._send(404, b"nope")
            elif self.server.mode == "bad":
                self._send(200, b"<html>not json</html>")
            else:
                self._send(500, b"boom")

        def _send(self, code, body):
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    server.mode = "ok"
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield server, seen
    server.shutdown()
    server.server_close()


def _url(server):
    return f"http://127.0.0.1:{server.server_address[1]}"


def test_tcp_online_reports_latency(http_server):
    server, _ = http_server
    status = gateway.tcp_status(_url(server))
    assert status["online"] is True
    assert isinstance(status["latency_ms"], float)


def test_tcp_offline_on_closed_port():
    # Bind then close to get a port nothing listens on.
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    assert gateway.tcp_status(f"http://127.0.0.1:{port}") == {"online": False, "latency_ms": None}


@pytest.mark.parametrize("bad", ["http://127.0.0.1", "not a url"])
def test_tcp_bad_url_is_offline_not_raise(bad):
    assert gateway.tcp_status(bad) == {"online": False, "latency_ms": None}


def test_analytics_keeps_numeric_totals_only(http_server):
    server, seen = http_server
    server.mode = "ok"
    result = gateway.analytics_summary(_url(server), "24h")
    assert result == {"range": "24h", "totals": {"requests": 12, "input_tokens": 3000,
                                                 "output_tokens": 900}}
    assert seen["path"] == "/api/analytics/summary?range=24h"


def test_analytics_sends_no_authorization_header(http_server, monkeypatch):
    server, seen = http_server
    monkeypatch.setenv("ANTHROPIC_AUTH_TOKEN", "secret-should-not-go-out")
    gateway.analytics_summary(_url(server))
    assert seen["auth"] is None


@pytest.mark.parametrize("mode", ["401", "404", "500", "bad"])
def test_analytics_hidden_on_error(http_server, mode):
    server, _ = http_server
    server.mode = mode
    assert gateway.analytics_summary(_url(server)) is None


def test_analytics_hidden_when_unreachable():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    assert gateway.analytics_summary(f"http://127.0.0.1:{port}") is None


def test_gateway_status_combines(http_server, monkeypatch):
    server, _ = http_server
    server.mode = "401"
    from app import settings_store
    status = gateway.gateway_status(settings=settings_store.AppSettings(gateway_url=_url(server)))
    assert status["online"] is True
    assert status["analytics"] is None
    assert status["url"] == _url(server)
