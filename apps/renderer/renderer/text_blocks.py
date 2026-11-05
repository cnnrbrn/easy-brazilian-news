from dataclasses import dataclass


@dataclass(frozen=True)
class Word:
    text: str
    start: float
    end: float
    line_break: bool = False


@dataclass(frozen=True)
class TextBlock:
    words: list[Word]

    @property
    def start(self) -> float:
        return self.words[0].start

    @property
    def end(self) -> float:
        return self.words[-1].end


def split_into_text_blocks(words: list[Word]) -> list[TextBlock]:
    blocks = []
    current_words = []

    for word in words:
        current_words.append(word)
        if word.line_break:
            blocks.append(TextBlock(current_words))
            current_words = []

    if current_words:
        blocks.append(TextBlock(current_words))

    return blocks
