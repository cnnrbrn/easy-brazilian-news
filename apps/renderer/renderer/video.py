import subprocess
import tempfile
from collections.abc import Iterator
from itertools import chain
from pathlib import Path

from PIL import ImageFont

from renderer import settings
from renderer.frame import draw_end_frame, frame_at, load_font
from renderer.text_blocks import TextBlock, Word, split_into_text_blocks
from renderer.timeline import block_at, word_at


def render(words: list[Word], audio_bytes: bytes) -> bytes:
    with tempfile.TemporaryDirectory() as folder:
        audio_path = Path(folder) / "audio"
        video_path = Path(folder) / "video.mp4"
        audio_path.write_bytes(audio_bytes)

        blocks = split_into_text_blocks(words)
        transcript_frames = generate_frames(blocks, audio_duration(audio_path), load_font())
        frames = chain(transcript_frames, end_frames())
        encode(frames, audio_path, video_path)

        return video_path.read_bytes()


def audio_duration(audio_path: Path) -> float:
    command = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "csv=p=0",
        str(audio_path),
    ]  # fmt: skip
    result = subprocess.run(command, capture_output=True, text=True, check=True)
    return float(result.stdout)


def generate_frames(
    blocks: list[TextBlock], duration: float, font: ImageFont.FreeTypeFont
) -> Iterator[bytes]:
    frame = None
    shown = None

    for index in range(round(duration * settings.FPS)):
        time = index / settings.FPS
        block = block_at(blocks, time)
        on_screen = (block, word_at(block, time) if block else None)

        # The picture only changes with the block or the spoken word, so most frames are repeats.
        if frame is None or on_screen != shown:
            frame = frame_at(blocks, time, font).tobytes()
            shown = on_screen

        yield frame


def end_frames() -> Iterator[bytes]:
    frame = draw_end_frame().tobytes()
    for _ in range(settings.END_FRAME_SECONDS * settings.FPS):
        yield frame


def encode(frames: Iterator[bytes], audio_path: Path, video_path: Path) -> None:
    command = [
        "ffmpeg",
        "-loglevel", "error",
        # Raw RGB frames from stdin, at the size and rate they were drawn.
        "-f", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{settings.VIDEO_WIDTH}x{settings.VIDEO_HEIGHT}",
        "-r", str(settings.FPS),
        "-i", "-",
        "-i", str(audio_path),
        "-c:v", "libx264",
        "-crf", str(settings.VIDEO_QUALITY),
        # The colour format browsers and YouTube expect.
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        # loudnorm: YouTube's -14 LUFS. YouTube turns loud videos down but never quiet ones up, and
        # ElevenLabs' audio comes out around -27. Peaks stay under -1.5 dB so the AAC doesn't clip.
        # apad: silence after the narration, so the end frame isn't cut off when the audio ends.
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,apad",
        # loudnorm works at 192 kHz and would output that unless told otherwise.
        "-ar", "48000",
        "-shortest",
        str(video_path),
    ]  # fmt: skip

    with subprocess.Popen(command, stdin=subprocess.PIPE, stderr=subprocess.PIPE) as ffmpeg:
        try:
            for frame in frames:
                ffmpeg.stdin.write(frame)
            ffmpeg.stdin.close()
        except BrokenPipeError:
            pass  # ffmpeg stopped early; its error message is raised below.
        error_output = ffmpeg.stderr.read().decode()

    if ffmpeg.returncode != 0:
        raise RuntimeError(f"ffmpeg failed: {error_output}")
