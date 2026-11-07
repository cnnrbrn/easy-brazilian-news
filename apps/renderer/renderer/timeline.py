from bisect import bisect_right

from renderer.text_blocks import TextBlock, Word


def last_started[T: (TextBlock, Word)](items: list[T], time: float) -> T | None:
    # The last item to have started, so it stays current through the pause after it.
    index = bisect_right(items, time, key=lambda item: item.start) - 1
    if index < 0:
        return None
    return items[index]


def block_at(blocks: list[TextBlock], time: float) -> TextBlock | None:
    return last_started(blocks, time)


def word_at(block: TextBlock, time: float) -> Word | None:
    return last_started(block.words, time)
