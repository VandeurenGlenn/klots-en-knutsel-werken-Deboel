"""Remove near-white background from robby.png using a flood-fill from edges."""
from collections import deque
from PIL import Image
import numpy as np

SRC = "assets/robby.png"
DST = "assets/robby.png"
BACKUP = "assets/robby.original.png"

img = Image.open(SRC).convert("RGBA")
arr = np.array(img)
h, w, _ = arr.shape

# Backup original (only once)
import os
if not os.path.exists(BACKUP):
    img.save(BACKUP)

rgb = arr[..., :3].astype(np.int16)
# "near white" mask
white_mask = np.all(rgb >= 225, axis=-1)

# Flood fill from edges to only erase background-connected white
visited = np.zeros((h, w), dtype=bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if white_mask[y, x] and not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if white_mask[y, x] and not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))

while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and white_mask[ny, nx]:
            visited[ny, nx] = True
            q.append((ny, nx))

# Soft alpha at boundary: anything in `visited` becomes transparent.
# For partially-white pixels adjacent to visited area, fade alpha based on whiteness.
alpha = arr[..., 3].copy()
alpha[visited] = 0

# Soften the edge: pixels neighboring transparency that are off-white -> reduced alpha
pad = np.pad(visited, 1, constant_values=False)
neighbor_trans = (
    pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]
)
brightness = rgb.mean(axis=-1)
edge = neighbor_trans & ~visited & (brightness > 200)
fade = np.clip((255 - brightness) / 55.0, 0.0, 1.0)
alpha_f = alpha.astype(np.float32)
alpha_f[edge] = alpha_f[edge] * fade[edge]
arr[..., 3] = np.clip(alpha_f, 0, 255).astype(np.uint8)

Image.fromarray(arr, "RGBA").save(DST)
print(f"Done. Backup at {BACKUP}")
