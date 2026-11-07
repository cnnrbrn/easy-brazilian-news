import argparse
import os
import sys
import urllib.error
from pathlib import Path

from renderer.api import ApiClient, ApiError
from renderer.video import render

OUTPUT_FOLDER = Path("renders")


def render_episode(client: ApiClient, episode_id: int, output_folder: Path) -> Path:
    episode = client.fetch_episode(episode_id)
    video_path = output_folder / f"episode-{episode_id}.mp4"

    output_folder.mkdir(exist_ok=True)
    video_path.write_bytes(render(episode.words, episode.audio))

    # Only after the file is saved, so a failed render never shows as done.
    client.mark_done(episode_id)
    return video_path


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m renderer", description="Render an episode.")
    parser.add_argument("episode_id", type=int)
    episode_id = parser.parse_args(arguments).episode_id

    api_url = os.environ.get("API_URL")
    token = os.environ.get("RENDER_TOKEN")
    if not api_url or not token:
        print("Set API_URL and RENDER_TOKEN in apps/renderer/.env", file=sys.stderr)
        return 1

    print(f"Rendering episode {episode_id}...")
    try:
        video_path = render_episode(ApiClient(api_url, token), episode_id, OUTPUT_FOLDER)
    except (ApiError, urllib.error.URLError) as error:
        print(f"Render failed: {error}", file=sys.stderr)
        return 1

    print(f"Saved {video_path}")
    return 0
