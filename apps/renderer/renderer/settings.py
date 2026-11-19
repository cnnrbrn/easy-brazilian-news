from pathlib import Path

from renderer.tokens import color_token, load_tokens

# The same file as the site's theme, two folders above apps/renderer. In Docker the app is /app,
# whose parent's parent is /, so the Dockerfile copies it to /packages/tokens.
REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent
TOKENS_PATH = REPO_ROOT / "packages" / "tokens" / "tokens.json"
TOKENS = load_tokens(TOKENS_PATH)

VIDEO_WIDTH = 1920
VIDEO_HEIGHT = 1080
FPS = 30
# ffmpeg quality, 0 is lossless and 51 is worst. 23 is ffmpeg's default.
VIDEO_QUALITY = 23
BACKGROUND_COLOR = color_token(TOKENS, "video-bg")
TEXT_COLOR = color_token(TOKENS, "video-text")
# Placeholder: the old Spanish site's colour, until this site has its own.
HIGHLIGHT_COLOR = (250, 75, 48)
FONT_SIZE = 100
LINE_SPACING = 1.5
TEXT_MARGIN = 100
FONT_PATH = Path(__file__).resolve().parent.parent / "assets" / "Inter-SemiBold.ttf"
