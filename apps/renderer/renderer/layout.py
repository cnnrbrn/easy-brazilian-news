from dataclasses import dataclass

from PIL import ImageFont

from renderer import settings
from renderer.text_blocks import Word


@dataclass(frozen=True)
class PlacedWord:
    word: Word
    x: int
    y: int


def line_width(words: list[Word], font: ImageFont.FreeTypeFont) -> float:
    word_widths = sum(font.getlength(word.text) for word in words)
    return word_widths + font.getlength(" ") * (len(words) - 1)


def wrap_words(words: list[Word], font: ImageFont.FreeTypeFont, max_width: int) -> list[list[Word]]:
    lines = []
    current_line = []

    for word in words:
        # A word wider than max_width still gets a line of its own.
        if current_line and line_width([*current_line, word], font) > max_width:
            lines.append(current_line)
            current_line = []
        current_line.append(word)

    if current_line:
        lines.append(current_line)

    return lines


def layout_text_block(words: list[Word], font: ImageFont.FreeTypeFont) -> list[PlacedWord]:
    max_width = settings.VIDEO_WIDTH - 2 * settings.TEXT_MARGIN
    lines = wrap_words(words, font, max_width)
    line_height = int(settings.FONT_SIZE * settings.LINE_SPACING)
    top = (settings.VIDEO_HEIGHT - len(lines) * line_height) // 2
    space_width = font.getlength(" ")
    placed_words = []

    for line_number, line in enumerate(lines):
        y = top + line_number * line_height
        x = (settings.VIDEO_WIDTH - line_width(line, font)) / 2
        for word in line:
            placed_words.append(PlacedWord(word=word, x=int(x), y=y))
            x += font.getlength(word.text) + space_width

    return placed_words
