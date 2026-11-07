from bisect import bisect_right

from renderer.text_blocks import TextBlock


def block_at(blocks: list[TextBlock], time: float) -> TextBlock | None:
    # The last block to have started, so it stays on screen through the pause after it.
    index = bisect_right(blocks, time, key=lambda block: block.start) - 1
    if index < 0:
        return None
    return blocks[index]
