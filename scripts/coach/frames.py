"""Cuts stills out of a recording and lays them out on sheets, each labelled with the game clock. Used by fights.mjs.

python frames.py VIDEO OFFSET OUT_PREFIX T [T ...]   (T in seconds of game clock; the recording is only ever read)
Prints one sheet path per line. Needs opencv-python.
"""
import sys

import cv2
import numpy as np

video, offset, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
times = [float(t) for t in sys.argv[4:]]
COLS, ROWS, WIDTH = 2, 2, 900

capture = cv2.VideoCapture(video)
if not capture.isOpened():
    sys.exit(f"Can't open {video}")
tiles = []
for t in times:
    capture.set(cv2.CAP_PROP_POS_MSEC, (t + offset) * 1000)
    ok, frame = capture.read()
    if not ok:
        continue
    h, w = frame.shape[:2]
    # The player's own health, cooldowns and gold again at full size: too small to read in the shrunken picture.
    hud = frame[round(h * 0.885) :, round(w * 0.24) : round(w * 0.70)]
    # Beside it, the panel of whoever the player last clicked, which has that champion's exact health.
    target = frame[: round(h * 0.09), : round(w * 0.175)]
    high = 100
    strip = [cv2.resize(x, (round(x.shape[1] * high / x.shape[0]), high), interpolation=cv2.INTER_AREA if x.shape[0] > high else cv2.INTER_CUBIC) for x in (hud, target)]
    hud = np.zeros((high, WIDTH, 3), np.uint8)
    row = np.hstack(strip)
    row = cv2.resize(row, (WIDTH, round(high * WIDTH / row.shape[1])), interpolation=cv2.INTER_AREA)[:high]
    hud[: row.shape[0], : row.shape[1]] = row
    frame = cv2.resize(frame, (WIDTH, round(h * WIDTH / w)), interpolation=cv2.INTER_AREA)
    # Above the picture, not on it: the corner holds the score and the clock.
    bar = np.zeros((26, WIDTH, 3), np.uint8)
    cv2.putText(bar, f"{int(t // 60)}:{t % 60:05.2f}", (6, 19), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    tiles.append(np.vstack([bar, frame, hud]))
for i in range(0, len(tiles), COLS * ROWS):
    part = tiles[i : i + COLS * ROWS]
    while len(part) % COLS:
        part.append(np.zeros_like(tiles[0]))
    sheet = np.vstack([np.hstack(part[r : r + COLS]) for r in range(0, len(part), COLS)])
    name = f"{out}-{i // (COLS * ROWS) + 1}.jpg"
    # imencode, because imwrite can't handle every Windows path.
    cv2.imencode(".jpg", sheet, [cv2.IMWRITE_JPEG_QUALITY, 84])[1].tofile(name)
    print(name)
