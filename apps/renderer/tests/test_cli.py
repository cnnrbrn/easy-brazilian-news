import pytest

from renderer import cli
from renderer.api import ApiClient
from tests.conftest import AUDIO, TOKEN


def fake_render(words, audio_bytes):
    return b"fake mp4 for " + audio_bytes


def test_saves_the_video_then_marks_the_episode_done(fake_api, tmp_path, monkeypatch):
    monkeypatch.setattr(cli, "render", fake_render)

    video_path = cli.render_episode(ApiClient(fake_api.url, TOKEN), 7, tmp_path)

    assert video_path == tmp_path / "episode-7.mp4"
    assert video_path.read_bytes() == b"fake mp4 for " + AUDIO
    assert fake_api.requests == [
        ("GET", "/api/render/episodes/7"),
        ("POST", "/api/render/episodes/7/done"),
    ]


def test_does_not_mark_done_when_the_render_fails(fake_api, tmp_path, monkeypatch):
    def failing_render(words, audio_bytes):
        raise RuntimeError("ffmpeg failed")

    monkeypatch.setattr(cli, "render", failing_render)

    with pytest.raises(RuntimeError):
        cli.render_episode(ApiClient(fake_api.url, TOKEN), 7, tmp_path)

    assert fake_api.requests == [("GET", "/api/render/episodes/7")]


def test_prints_the_error_and_exits_with_1_when_refused(fake_api, monkeypatch, capsys):
    monkeypatch.setenv("API_URL", fake_api.url)
    monkeypatch.setenv("RENDER_TOKEN", "wrong-token")

    assert cli.main(["7"]) == 1
    assert "401" in capsys.readouterr().err
