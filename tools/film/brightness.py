"""Mean luma (0..1) of a picture file, sampled every 15th frame. Target 0.55-0.64 per scene (SHOT-PLAN lessons); prints a flag when a sample is outside 0.45-0.75."""
import subprocess, sys, re
r = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", "select='not(mod(n,15))',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-"], capture_output=True, text=True)
v = [float(x) / 255 for x in re.findall(r"YAVG=([0-9.]+)", r.stdout)]
if not v: print("brightness: no samples"); sys.exit()
low = [i * 15 for i, x in enumerate(v) if x < 0.45]; high = [i * 15 for i, x in enumerate(v) if x > 0.75]
print(f"brightness mean {sum(v)/len(v):.3f}  min {min(v):.3f}  max {max(v):.3f}  ({len(v)} samples)" + (f"  TOO DARK at frames {low[:12]}" if low else "") + (f"  TOO BRIGHT at frames {high[:12]}" if high else ""))
