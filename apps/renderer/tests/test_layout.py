import pytest

from renderer import settings
from renderer.frame import load_font
from renderer.layout import PlacedWord, layout_text_block, line_width, wrap_words
from renderer.text_blocks import Word


@pytest.fixture
def font():
    return load_font()


def make_words(text: str) -> list[Word]:
    return [Word(text=word, start=0, end=1) for word in text.split()]


def group_by_line(placed_words: list[PlacedWord]) -> list[list[PlacedWord]]:
    lines = {}
    for placed_word in placed_words:
        lines.setdefault(placed_word.y, []).append(placed_word)
    return list(lines.values())


def test_short_text_stays_on_one_line(font):
    lines = wrap_words(make_words("Bem vindos"), font, 1000)

    assert [[word.text for word in line] for line in lines] == [["Bem", "vindos"]]


def test_long_text_wraps_without_exceeding_the_width_or_losing_words(font):
    words = make_words("No dia três de outubro cinquenta mil pessoas foram às ruas " * 3)

    lines = wrap_words(words, font, 1000)

    assert len(lines) > 1
    assert all(line_width(line, font) <= 1000 for line in lines)
    assert [word for line in lines for word in line] == words


def test_word_wider_than_the_line_gets_its_own_line(font):
    lines = wrap_words(make_words("a extraordinariamente b"), font, 300)

    assert [[word.text for word in line] for line in lines] == [
        ["a"],
        ["extraordinariamente"],
        ["b"],
    ]


def test_each_line_is_centred_horizontally(font):
    words = make_words("No dia três de outubro cinquenta mil pessoas foram às ruas " * 2)

    for line in group_by_line(layout_text_block(words, font)):
        left_gap = line[0].x
        right_gap = settings.VIDEO_WIDTH - (line[-1].x + font.getlength(line[-1].word.text))
        assert abs(left_gap - right_gap) <= 2


def test_words_stay_inside_the_margins(font):
    words = make_words("No dia três de outubro cinquenta mil pessoas foram às ruas " * 2)

    for placed_word in layout_text_block(words, font):
        right_edge = placed_word.x + font.getlength(placed_word.word.text)
        assert placed_word.x >= settings.TEXT_MARGIN
        assert right_edge <= settings.VIDEO_WIDTH - settings.TEXT_MARGIN


def test_lines_are_centred_vertically(font):
    words = make_words("No dia três de outubro cinquenta mil pessoas foram às ruas " * 2)

    lines = group_by_line(layout_text_block(words, font))

    line_height = int(settings.FONT_SIZE * settings.LINE_SPACING)
    top_gap = lines[0][0].y
    bottom_gap = settings.VIDEO_HEIGHT - (lines[-1][0].y + line_height)
    assert abs(top_gap - bottom_gap) <= 1


def test_no_words_gives_no_placed_words(font):
    assert layout_text_block([], font) == []
