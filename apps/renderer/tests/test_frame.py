import unicodedata

import pytest
from PIL import ImageChops

from renderer import settings
from renderer.frame import draw_text_frame, load_font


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
