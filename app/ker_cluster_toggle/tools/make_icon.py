# SPDX-License-Identifier: GPL-3.0-or-later
# 140x140 tile icon: a white power symbol on a red rounded tile (as ker_drive_log_usb/tools/make_icon.py). Needs Pillow.
#   python tools/make_icon.py <out.png>
import sys
from PIL import Image, ImageDraw
out = sys.argv[1] if len(sys.argv) > 1 else "ker_cluster_toggle_icon.png"
S = 4; N = 140 * S
img = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
d.rounded_rectangle([8 * S, 8 * S, N - 8 * S, N - 8 * S], radius=28 * S, fill=(180, 34, 54, 255))
white = (240, 242, 245, 255); w = 11 * S; c = 70 * S; r = 30 * S
d.arc([c - r, c - r + 6 * S, c + r, c + r + 6 * S], start=-60, end=240, fill=white, width=w)
d.line([(c, 30 * S), (c, 70 * S)], fill=white, width=w)
for y in (30 * S, 70 * S): d.ellipse([c - w // 2, y - w // 2, c + w // 2, y + w // 2], fill=white)
img.resize((140, 140), Image.LANCZOS).save(out)
