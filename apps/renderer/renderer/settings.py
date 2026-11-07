from pathlib import Path

VIDEO_WIDTH = 1920
VIDEO_HEIGHT = 1080
FPS = 30
# ffmpeg quality, 0 is lossless and 51 is worst. 23 is ffmpeg's default.
VIDEO_QUALITY = 23
BACKGROUND_COLOR = (28, 27, 31)
TEXT_COLOR = (211, 208, 204)
# Placeholder: the old Spanish site's colour, until this site has its own.
HIGHLIGHT_COLOR = (250, 75, 48)
FONT_SIZE = 100
LINE_SPACING = 1.5
TEXT_MARGIN = 100
FONT_PATH = Path(__file__).resolve().parent.parent / "assets" / "Inter-SemiBold.ttf"
