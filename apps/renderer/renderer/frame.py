from PIL import Image, ImageDraw, ImageFont

from renderer import settings


def load_font() -> ImageFont.FreeTypeFont:
    # No fallback: Pillow's default font could silently draw accents wrongly.
    return ImageFont.truetype(settings.FONT_PATH, settings.FONT_SIZE)


def draw_text_frame(text: str) -> Image.Image:
    size = (settings.VIDEO_WIDTH, settings.VIDEO_HEIGHT)
    image = Image.new("RGB", size, settings.BACKGROUND_COLOR)
    draw = ImageDraw.Draw(image)
    position = (settings.VIDEO_WIDTH / 2, settings.VIDEO_HEIGHT / 2)
    draw.text(position, text, font=load_font(), fill=settings.TEXT_COLOR, anchor="mm")
    return image
