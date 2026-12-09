"""Calm-camera gate for a rendered picture (chapter or whole film). Elron's rules, not another channel's pace.

    python tools/qa_motion.py render/ch01-picture.mp4          # full size or the 540x960 preview, both work

Rules it measures (Elron, 2026-12-04, Black and white:
"Avoid too much camera movements", "Why ... all people swaying non stop?"):
  - the camera is still most of the time: each shot holds a locked composition, at most one slow eased move
  - no whips, snap-ins or slams; no rolling horizon
  - nothing frozen for more than 2 s (a blink, a glance or a story action keeps a held shot alive)
  - hard cuts: listed for information only; frame_check.py gates them against the plan (a card popping in on a word looks like a cut here)
Limits come from the approved Black and white film (camera moving on 11 % of frames, speed p99 1.1 px/frame).
The tax story (before that round) fails on purpose: camera moving on 79 % of frames, speed p99 11 px/frame.
Speeds are optical-flow pixels per frame on a 180x320 copy, so the preview and the master measure the same.
Exit 0 = PASS, 1 = FAIL.
"""
import os, subprocess, sys, tempfile
import numpy as np

LIMITS = [  # name, op, limit
    ("camera moving frames %", "<=", 25.0),
    ("camera speed p99 px/frame", "<=", 2.0),
    ("fastest move p99.9 px/frame", "<=", 5.0),
    ("horizon roll p99 deg/frame", "<=", 0.15),
    ("longest frozen stretch s", "<=", 2.0),
]
FPS = 30


def measure(video):
    here = os.path.dirname(os.path.abspath(__file__))
    npz = os.path.join(tempfile.mkdtemp(), "m.npz")
    subprocess.run([sys.executable, os.path.join(here, "motion.py"), video, npz], check=True)
    z = np.load(npz)
    return {k: z["data"][:, i] for i, k in enumerate(z["cols"])}


def longest(mask):
    best = run = 0
    for x in mask:
        run = run + 1 if x else 0
        best = max(best, run)
    return best


def hard_cuts(video):
    """A cut = one frame whose colour histogram jumps far more than its neighbours (a dissolve spreads the change over ~12 frames)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", "scale=36:64:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 64, 36, 3)
    h = np.array([np.concatenate([np.histogram(f[..., c], 16, (0, 256))[0] for c in range(3)]) for f in v], np.float32)
    h /= v.shape[1] * v.shape[2]
    d = np.abs(np.diff(h, axis=0)).sum(1)
    cuts = []
    for i in range(len(d)):
        around = np.concatenate([d[max(0, i - 6):i], d[i + 1:i + 7]])
        if d[i] > 0.6 and d[i] > 4 * max(np.median(around) if len(around) else 0, 0.02):
            cuts.append(i + 1)
    return cuts


def main():
    video = os.path.abspath(sys.argv[1])
    D = measure(video)
    cam = np.maximum(D["glob_mag"], np.abs(D["scale"] - 1) * 90)
    local = D["moving_frac"]
    frozen = (cam <= 0.08) & (local <= 0.003)
    cuts = hard_cuts(video)
    vals = {
        "camera moving frames %": 100 * np.mean(cam > 0.08),
        "camera speed p99 px/frame": float(np.percentile(cam, 99)),
        "fastest move p99.9 px/frame": float(np.percentile(cam, 99.9)),
        "horizon roll p99 deg/frame": float(np.percentile(np.abs(D["rot"]), 99)),
        "longest frozen stretch s": longest(frozen) / FPS,
    }
    fails = 0
    for name, op, lim in LIMITS:
        ok = vals[name] <= lim
        fails += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {name:30s} {vals[name]:8.2f}   (limit {op} {lim})")
    print(f"info  {'avg moving area %':30s} {100 * local.mean():8.2f}   (report only)")
    print(f"info  {'hard-cut-like jumps':30s} {len(cuts):8d}   (report only; frame_check.py checks them against the plan) {cuts[:10]}")
    if fails:
        print(f"\nRESULT: {fails} FAIL(S). Slow or remove camera moves (one eased move per shot at most), drop sway and roll; "
              "a frozen stretch gets a blink, glance or story action, never camera motion.")
    else:
        print("\nRESULT: PASS")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
