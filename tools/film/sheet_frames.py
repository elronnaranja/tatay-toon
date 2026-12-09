"""Contact sheet of chosen frames:  python sheet_frames.py <frames dir> <out.jpg> <f1,f2,...> [cols] [thumb width]"""
import sys, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; frames = [int(x) for x in sys.argv[3].split(',')]; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3; tw = int(sys.argv[5]) if len(sys.argv) > 5 else 640
th = tw * 16 // 9; rows = (len(frames) + cols - 1) // cols
im = Image.new('RGB', (cols * tw, rows * th), 'black'); dr = ImageDraw.Draw(im)
for i, f in enumerate(frames):
    p = os.path.join(d, f'f{f:04d}.jpg')
    if not os.path.exists(p): continue
    t = Image.open(p).convert('RGB').resize((tw, th), Image.LANCZOS); im.paste(t, ((i % cols) * tw, (i // cols) * th))
    dr.rectangle([(i % cols) * tw, (i // cols) * th, (i % cols) * tw + 110, (i // cols) * th + 22], fill='black'); dr.text(((i % cols) * tw + 4, (i // cols) * th + 4), f'f{f} {f/30:.2f}s', fill='white')
im.save(out, quality=88)
