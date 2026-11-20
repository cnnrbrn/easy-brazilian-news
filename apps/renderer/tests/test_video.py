import json
import subprocess

import pytest

from renderer import settings
from renderer.frame import frame_at, load_font
from renderer.text_blocks import Word, split_into_text_blocks
from renderer.video import generate_frames, render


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


def test_reused_frames_match_drawing_every_frame(monkeypatch):
    monkeypatch.setattr(settings, "FPS", 10)
    font = load_font()
    words = [
        Word("Bom", 0.2, 0.5),
        Word("dia", 0.5, 1.0, line_break=True),
        Word("Brasil", 1.0, 1.5),
    ]
    blocks = split_into_text_blocks(words)

    frames = list(generate_frames(blocks, 2, font))

    assert frames == [frame_at(blocks, index / 10, font).tobytes() for index in range(20)]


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
    # The narration, then the end frame.
    expected = 2 + settings.END_FRAME_SECONDS
    assert float(info["format"]["duration"]) == pytest.approx(expected, abs=0.1)
