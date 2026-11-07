import pytest

from renderer.api import ApiClient, ApiError
from renderer.text_blocks import Word
from tests.conftest import AUDIO, TOKEN


def test_fetches_the_words_and_audio(fake_api):
    episode = ApiClient(fake_api.url, TOKEN).fetch_episode(7)

    assert episode.words == [
        Word("Bom", 0, 0.4),
        Word("dia.", 0.4, 0.9, line_break=True),
    ]
    assert episode.audio == AUDIO
    assert fake_api.requests == [("GET", "/api/render/episodes/7")]


def test_marks_the_episode_done(fake_api):
    ApiClient(fake_api.url, TOKEN).mark_done(7)

    assert fake_api.requests == [("POST", "/api/render/episodes/7/done")]


def test_raises_the_api_message_when_refused(fake_api):
    with pytest.raises(ApiError, match="401: .*Unauthorized"):
        ApiClient(fake_api.url, "wrong-token").fetch_episode(7)
