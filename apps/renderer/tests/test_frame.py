import unicodedata

import pytest
from PIL import ImageChops

from renderer import settings
from renderer.frame import blank_frame, draw_text_frame, frame_at, load_font, marker_box
from renderer.layout import PlacedWord, layout_text_block
from renderer.text_blocks import TextBlock, Word


def test_accent_adds_only_the_mark_above_the_letter():
    changed_area = ImageChops.difference(draw_text_frame("nao"), draw_text_frame("não")).getbbox()

    assert changed_area is not None
    _, top, _, bottom = changed_area
    # A missing glyph would replace the whole letter, not add a small mark.
    assert bottom - top < settings.FONT_SIZE / 4


@pytest.mark.parametrize("text", ["ação", "não", "português"])
def test_decomposed_accents_render_the_same_as_composed(text):
    composed = draw_text_frame(unicodedata.normalize("NFC", text))
    decomposed = draw_text_frame(unicodedata.normalize("NFD", text))

    assert ImageChops.difference(composed, decomposed).getbbox() is None


def test_missing_font_raises_instead_of_falling_back(monkeypatch):
    monkeypatch.setattr(settings, "FONT_PATH", settings.FONT_PATH.with_name("missing.ttf"))

    with pytest.raises(OSError):
        load_font()


font = load_font()
blocks = [TextBlock([Word("Bom", 0.5, 1.0), Word("dia", 1.0, 2.0)])]


def colors_of_word(image, placed: PlacedWord) -> set[tuple[int, int, int]]:
    left, top, right, bottom = font.getbbox(placed.word.text)
    word_area = image.crop((placed.x + left, placed.y + top, placed.x + right, placed.y + bottom))
    return {color for _, color in word_area.getcolors(maxcolors=word_area.width * word_area.height)}


def test_frame_is_blank_before_the_first_word():
    assert ImageChops.difference(frame_at(blocks, 0.2, font), blank_frame()).getbbox() is None


def test_only_the_spoken_word_gets_the_marker():
    image = frame_at(blocks, 1.5, font)
    bom, dia = layout_text_block(blocks[0].words, font)

    assert settings.MARKER_COLOR in colors_of_word(image, dia)
    assert settings.ON_MARKER_COLOR in colors_of_word(image, dia)
    assert settings.MARKER_COLOR not in colors_of_word(image, bom)
    assert settings.TEXT_COLOR in colors_of_word(image, bom)


def test_marker_is_the_same_height_for_short_and_tall_words():
    short_word = PlacedWord(word=Word("a", 0, 1), x=0, y=0)
    tall_word = PlacedWord(word=Word("São", 0, 1), x=0, y=0)
    _, short_top, _, short_bottom = marker_box(short_word, font)
    _, tall_top, _, tall_bottom = marker_box(tall_word, font)

    assert (short_top, short_bottom) == (tall_top, tall_bottom)


def test_marker_stops_before_the_next_word():
    bom, dia = layout_text_block(blocks[0].words, font)
    _, _, marker_right, _ = marker_box(bom, font)

    assert marker_right < dia.x
