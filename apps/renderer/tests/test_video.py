import json
import subprocess

import pytest

from renderer import settings
from renderer.text_blocks import Word
from renderer.video import render


def make_audio(seconds: float) -> bytes:
    # A tone made by ffmpeg, so the test needs no audio file.
    command = [
        "ffmpeg", "-loglevel", "error",
        "-f", "lavfi", "-i", f"sine=duration={seconds}",
        "-f", "mp3", "-",
    ]  # fmt: skip
    return subprocess.run(command, capture_output=True, check=True).stdout


def probe(video_path) -> dict:
    command = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration:stream=codec_type,codec_name,width,height",
        "-of", "json",
        str(video_path),
    ]  # fmt: skip
    return json.loads(subprocess.run(command, capture_output=True, check=True).stdout)


@pytest.mark.slow
def test_renders_an_mp4_with_video_and_audio(tmp_path):
    words = [Word("Bom", 0.2, 0.8), Word("dia", 0.8, 1.6)]
    video_path = tmp_path / "video.mp4"

    video_path.write_bytes(render(words, make_audio(2)))

    info = probe(video_path)
    video, audio = sorted(info["streams"], key=lambda stream: stream["codec_type"], reverse=True)
    assert video["codec_name"] == "h264"
    assert (video["width"], video["height"]) == (settings.VIDEO_WIDTH, settings.VIDEO_HEIGHT)
    assert audio["codec_name"] == "aac"
    assert float(info["format"]["duration"]) == pytest.approx(2, abs=0.1)
