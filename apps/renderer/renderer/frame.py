from PIL import Image, ImageDraw, ImageFont

from renderer import settings
from renderer.layout import layout_text_block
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


def draw_block_frame(
    block: TextBlock, spoken_word: Word | None, font: ImageFont.FreeTypeFont
) -> Image.Image:
    image = blank_frame()
    draw = ImageDraw.Draw(image)

    for placed in layout_text_block(block.words, font):
        is_spoken = placed.word == spoken_word
        color = settings.HIGHLIGHT_COLOR if is_spoken else settings.TEXT_COLOR
        draw.text((placed.x, placed.y), placed.word.text, font=font, fill=color)

    return image


def frame_at(blocks: list[TextBlock], time: float, font: ImageFont.FreeTypeFont) -> Image.Image:
    block = block_at(blocks, time)
    if block is None:
        return blank_frame()
    return draw_block_frame(block, word_at(block, time), font)
