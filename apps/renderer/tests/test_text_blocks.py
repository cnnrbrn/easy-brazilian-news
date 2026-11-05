from renderer.text_blocks import Word, split_into_text_blocks


def make_word(text: str, line_break: bool = False) -> Word:
    return Word(text=text, start=0, end=1, line_break=line_break)


def block_texts(words: list[Word]) -> list[list[str]]:
    return [[word.text for word in block.words] for block in split_into_text_blocks(words)]


def test_splits_after_each_word_with_a_line_break():
    words = [
        make_word("Bem"),
        make_word("vindos", True),
        make_word("ao"),
        make_word("Brasil", True),
    ]

    assert block_texts(words) == [["Bem", "vindos"], ["ao", "Brasil"]]


def test_keeps_words_after_the_last_line_break():
    words = [make_word("Bem", True), make_word("vindos")]

    assert block_texts(words) == [["Bem"], ["vindos"]]


def test_words_without_line_breaks_stay_in_one_block():
    assert block_texts([make_word("Bem"), make_word("vindos")]) == [["Bem", "vindos"]]


def test_no_words_gives_no_blocks():
    assert split_into_text_blocks([]) == []


def test_block_runs_from_its_first_word_start_to_its_last_word_end():
    words = [
        Word(text="Bem", start=1.0, end=1.5),
        Word(text="vindos", start=1.6, end=2.2, line_break=True),
    ]

    block = split_into_text_blocks(words)[0]

    assert (block.start, block.end) == (1.0, 2.2)
