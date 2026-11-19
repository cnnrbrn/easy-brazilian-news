import pytest

from renderer.tokens import color_token, hex_to_rgb

TOKENS = {
    "color": {
        "navy": {"$value": "#0B1530"},
        "dark-bg": {"$value": "{color.navy}"},
        "video-bg": {"$value": "{color.dark-bg}"},
    }
}


def test_hex_becomes_rgb():
    assert hex_to_rgb("#0B1530") == (11, 21, 48)


def test_alias_of_an_alias_resolves_to_the_colour():
    assert color_token(TOKENS, "video-bg") == (11, 21, 48)


def test_missing_token_names_itself():
    with pytest.raises(KeyError, match="color.video-text"):
        color_token(TOKENS, "video-text")
