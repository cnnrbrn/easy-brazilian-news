import base64
import json
import urllib.error
import urllib.request
from dataclasses import dataclass

from renderer.text_blocks import Word


class ApiError(Exception):
    pass


@dataclass(frozen=True)
class Episode:
    words: list[Word]
    audio: bytes


def word_from_json(word: dict) -> Word:
    return Word(
        text=word["text"],
        start=word["start"],
        end=word["end"],
        line_break=word.get("lineBreak", False),
    )


class ApiClient:
    def __init__(self, base_url: str, token: str):
        self.base_url = base_url.rstrip("/")
        self.token = token

    def fetch_episode(self, episode_id: int) -> Episode:
        body = json.loads(self._send("GET", f"/api/render/episodes/{episode_id}"))
        words = [word_from_json(word) for word in body["words"]]
        return Episode(words=words, audio=base64.b64decode(body["audioBase64"]))

    def mark_done(self, episode_id: int) -> None:
        self._send("POST", f"/api/render/episodes/{episode_id}/done")

    def _send(self, method: str, path: str) -> bytes:
        request = urllib.request.Request(
            self.base_url + path,
            method=method,
            headers={"Authorization": f"Bearer {self.token}"},
        )
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            # The API's own message, such as "Episode has no audio yet", says more than the code.
            message = error.read().decode()
            raise ApiError(f"{method} {path} failed with {error.code}: {message}") from error
