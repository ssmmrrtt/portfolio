"""Главные цвета фотографии: метод k-средних без сторонних библиотек."""


def distance(a, b) -> int:
    """Взвешенное расстояние: к зелёному глаз чувствительнее, чем к красному и синему."""
    return 3 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 2 * (a[2] - b[2]) ** 2


def palette(pixels, count=5, rounds=12) -> list[tuple[str, float]]:
    """Возвращает [(цвет, доля кадра)], сначала самый частый."""
    if not pixels:
        raise ValueError("в кадре нет точек")
    size = len(pixels)
    # Начинаем со среднего цвета, дальше берём самый непохожий на уже выбранные:
    # результат не зависит от случайности, а яркие детали не теряются
    centers = [tuple(sum(p[i] for p in pixels) / size for i in range(3))]
    while len(centers) < count:
        far = max(pixels, key=lambda p: min(distance(p, c) for c in centers))
        if min(distance(far, c) for c in centers) == 0:
            break  # в кадре меньше разных цветов, чем просили
        centers.append(far)
    for _ in range(rounds):
        groups = [[] for _ in centers]
        for p in pixels:
            groups[min(range(len(centers)), key=lambda i: distance(p, centers[i]))].append(p)
        groups = [g for g in groups if g]
        moved = [tuple(sum(p[i] for p in g) / len(g) for i in range(3)) for g in groups]
        if moved == centers:
            break
        centers = moved
    found = [("#%02X%02X%02X" % tuple(round(v) for v in c), len(g) / size) for c, g in zip(centers, groups)]
    return sorted(found, key=lambda f: -f[1])


def luminance(color: str) -> float:
    parts = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in parts)
    return .2126 * r + .7152 * g + .0722 * b


def contrast(a: str, b: str) -> float:
    """Контраст по WCAG, от 1 до 21."""
    dark, light = sorted((luminance(a), luminance(b)))
    return (light + .05) / (dark + .05)


def ink(color: str) -> str:
    """Чёрный или белый текст, смотря что читается лучше."""
    return max("#111111", "#FFFFFF", key=lambda c: contrast(c, color))
