import pytest

from tint import contrast, ink, palette


def test_finds_flat_colors_with_shares():
    pixels = [(255, 0, 0)] * 60 + [(0, 0, 255)] * 30 + [(255, 255, 255)] * 10
    assert palette(pixels, 3) == [("#FF0000", .6), ("#0000FF", .3), ("#FFFFFF", .1)]


def test_shares_cover_whole_photo():
    pixels = [(i * 7 % 256, i * 13 % 256, i * 29 % 256) for i in range(500)]
    found = palette(pixels)
    assert abs(sum(share for _, share in found) - 1) < 1e-9
    assert found == palette(pixels)  # без случайности


def test_one_color_photo():
    assert palette([(10, 20, 30)] * 40) == [("#0A141E", 1)]


def test_empty_photo():
    with pytest.raises(ValueError):
        palette([])


def test_contrast():
    assert round(contrast("#000000", "#FFFFFF"), 1) == 21
    assert ink("#FFE27A") == "#111111" and ink("#14213D") == "#FFFFFF"
