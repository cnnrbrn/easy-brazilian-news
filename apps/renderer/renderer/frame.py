from PIL import Image, ImageDraw, ImageFont

from renderer import settings
from renderer.layout import PlacedWord, layout_text_block
from renderer.text_blocks import TextBlock, Word
from renderer.timeline import block_at, word_at


def load_font() -> ImageFont.FreeTypeFont:
    # No fallback: Pillow's default font could silently draw accents wrongly.
    return ImageFont.truetype(settings.FONT_PATH, settings.FONT_SIZE)


def blank_frame() -> Image.Image:
    size = (settings.VIDEO_WIDTH, settings.VIDEO_HEIGHT)
    return Image.new("RGB", size, settings.BACKGROUND_COLOR)


def draw_text_frame(text: str) -> Image.Image:
    image = blank_frame()
    draw = ImageDraw.Draw(image)
    position = (settings.VIDEO_WIDTH / 2, settings.VIDEO_HEIGHT / 2)
    draw.text(position, text, font=load_font(), fill=settings.TEXT_COLOR, anchor="mm")
    return image


def marker_box(
    placed: PlacedWord, font: ImageFont.FreeTypeFont
) -> tuple[float, float, float, float]:
    # From the font's ascent and descent, not the word's own letters, so every box is the same
    # height and it doesn't jump between "a" and "São".
    ascent, descent = font.getmetrics()
    left = placed.x - settings.MARKER_PADDING
    right = placed.x + font.getlength(placed.word.text) + settings.MARKER_PADDING
    top = placed.y
    bottom = placed.y + ascent + descent
    return (left, top, right, bottom)


def draw_marker(image: Image.Image, box: tuple[float, float, float, float]) -> None:
    # Pillow doesn't smooth rounded corners, so the shape is drawn 4 times larger and scaled
    # down, which blends the edge pixels.
    scale = 4
    left, top, right, bottom = (round(edge) for edge in box)
    size = (right - left, bottom - top)
    large_shape = Image.new("L", (size[0] * scale, size[1] * scale), 0)
    large_corners = settings.MARKER_RADIUS * scale
    ImageDraw.Draw(large_shape).rounded_rectangle(
        (0, 0, large_shape.width - 1, large_shape.height - 1), radius=large_corners, fill=255
    )
    shape = large_shape.resize(size, Image.Resampling.LANCZOS)
    image.paste(settings.MARKER_COLOR, (left, top, right, bottom), shape)


def draw_block_frame(
    block: TextBlock, spoken_word: Word | None, font: ImageFont.FreeTypeFont
) -> Image.Image:
    image = blank_frame()
    draw = ImageDraw.Draw(image)

    for placed in layout_text_block(block.words, font):
        color = settings.TEXT_COLOR
        if placed.word == spoken_word:
            draw_marker(image, marker_box(placed, font))
            color = settings.ON_MARKER_COLOR
        draw.text((placed.x, placed.y), placed.word.text, font=font, fill=color)

    return image


def frame_at(blocks: list[TextBlock], time: float, font: ImageFont.FreeTypeFont) -> Image.Image:
    block = block_at(blocks, time)
    if block is None:
        return blank_frame()
    return draw_block_frame(block, word_at(block, time), font)
