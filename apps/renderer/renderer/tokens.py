import json
import re
from pathlib import Path

# An alias points at another token, as in "{color.dark-bg}".
ALIAS = re.compile(r"\{([\w-]+)\.([\w-]+)\}")

Rgb = tuple[int, int, int]


def load_tokens(path: Path) -> dict:
    with path.open(encoding="utf-8") as file:
        return json.load(file)


def token_value(tokens: dict, group: str, name: str) -> str:
    if name not in tokens.get(group, {}):
        raise KeyError(f"No design token {group}.{name}")

    value = tokens[group][name]["$value"]
    alias = ALIAS.fullmatch(value)
    if alias is None:
        return value
    return token_value(tokens, alias.group(1), alias.group(2))


def hex_to_rgb(hex_color: str) -> Rgb:
    digits = hex_color.removeprefix("#")
    red = int(digits[0:2], 16)
    green = int(digits[2:4], 16)
    blue = int(digits[4:6], 16)
    return (red, green, blue)


def color_token(tokens: dict, name: str) -> Rgb:
    return hex_to_rgb(token_value(tokens, "color", name))
