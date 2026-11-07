from renderer.text_blocks import TextBlock, Word
from renderer.timeline import block_at, word_at

# Block 1 is spoken from 0.5 to 4.0 seconds, then a pause, then block 2 from 4.6 to 9.0.
# There is also a short pause between "Bem" and "vindos".
bem = Word("Bem", 0.5, 1.0)
vindos = Word("vindos", 1.3, 4.0, line_break=True)
first_block = TextBlock([bem, vindos])
second_block = TextBlock([Word("ao", 4.6, 5.0), Word("Brasil", 5.0, 9.0)])
blocks = [first_block, second_block]


def test_nothing_is_on_screen_before_the_first_word():
    assert block_at(blocks, 0.2) is None


def test_shows_the_block_being_spoken():
    assert block_at(blocks, 2.0) == first_block
    assert block_at(blocks, 6.0) == second_block


def test_keeps_the_last_block_on_screen_during_a_pause():
    assert block_at(blocks, 4.3) == first_block


def test_switches_block_as_soon_as_the_next_one_starts():
    assert block_at(blocks, 4.6) == second_block


def test_keeps_the_last_block_on_screen_after_the_last_word():
    assert block_at(blocks, 12.0) == second_block


def test_finds_the_word_being_spoken():
    assert word_at(first_block, 0.7) == bem
    assert word_at(first_block, 2.0) == vindos


def test_keeps_the_last_word_highlighted_during_a_pause():
    assert word_at(first_block, 1.1) == bem
    assert word_at(first_block, 4.3) == vindos
