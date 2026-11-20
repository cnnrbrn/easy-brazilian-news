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
# The spoken word gets a box behind it, so it shows without colour vision (WCAG 1.4.1).
MARKER_COLOR = color_token(TOKENS, "marker")
ON_MARKER_COLOR = color_token(TOKENS, "dark-on-marker")
# A space in Inter SemiBold at 100px is 25px; 8px each side leaves 17px to the next word.
MARKER_PADDING = 8
MARKER_RADIUS = 10
FONT_SIZE = 100
LINE_SPACING = 1.5
TEXT_MARGIN = 100
FONT_PATH = Path(__file__).resolve().parent.parent / "assets" / "Inter-SemiBold.ttf"

# The end frame: logo, wordmark and site address, sizes from Paper's end frame at full size.
# 5 seconds, since YouTube's end screen (subscribe, next video) needs at least 5.
END_FRAME_SECONDS = 5
LOGO_PATH = FONT_PATH.with_name("logo-mark.png")
WORDMARK_FONT_PATH = FONT_PATH.with_name("BarlowCondensed-Bold.ttf")
WORDMARK_SIZE = 128
SITE_ADDRESS_FONT_PATH = FONT_PATH.with_name("Inter-Regular.ttf")
SITE_ADDRESS_SIZE = 44
SITE_ADDRESS_LINE_HEIGHT = 60
SITE_ADDRESS = "easybraziliannews.com"
SITE_ADDRESS_COLOR = color_token(TOKENS, "dark-muted")
END_FRAME_GAP = 40
