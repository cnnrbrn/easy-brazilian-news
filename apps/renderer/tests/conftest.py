import base64
import json
import threading
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest

TOKEN = "test-render-token"
AUDIO = b"fake mp3 bytes"
EPISODE_JSON = {
    "words": [
        {"text": "Bom", "start": 0, "end": 0.4},
        {"text": "dia.", "start": 0.4, "end": 0.9, "lineBreak": True},
    ],
    "audioBase64": base64.b64encode(AUDIO).decode(),
}


@dataclass
class FakeApi:
    url: str
    requests: list[tuple[str, str]] = field(default_factory=list)


@pytest.fixture
def fake_api():
    """A real HTTP server on a free port that answers like the render endpoints."""
    received = []

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.answer()

        def do_POST(self):
            self.answer()

        def answer(self):
            received.append((self.command, self.path))
            if self.headers["Authorization"] != f"Bearer {TOKEN}":
                self.send_json(401, {"message": "Unauthorized"})
            elif self.command == "GET":
                self.send_json(200, EPISODE_JSON)
            else:
                self.send_response(204)
                self.end_headers()

        def send_json(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass  # Keeps the test output quiet.

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    # A short poll interval, or shutdown waits up to half a second per test.
    serve = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01})
    serve.start()
    yield FakeApi(url=f"http://127.0.0.1:{server.server_port}", requests=received)
    server.shutdown()
    serve.join()
    server.server_close()
