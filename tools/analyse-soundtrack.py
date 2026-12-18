"""Regenerate the spectrum used by the music page from its distributed MP3."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np


ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "public/audio/descending-fields.mp3"
OUTPUT = ROOT / "source-materials/music/descending-fields-spectrum.json"
RATE, WINDOW, HZ, BANDS = 22050, 4096, 4, 55

def main():
    decoded = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(AUDIO), "-f", "f32le",
        "-ac", "1", "-ar", str(RATE), "pipe:1",
    ])
    mono = np.frombuffer(decoded, dtype="<f4")
    duration = json.loads((ROOT / "content/music-manifest.json").read_text())["durationSeconds"]
    padded = np.pad(mono, (WINDOW // 2, WINDOW))
    taper = np.hanning(WINDOW)
    # Use a Hann-windowed FFT centered on each time stamp. Interpolate peaks at
    # low frequencies where adjacent logarithmic bands are less than one bin apart.
    frequency = np.fft.rfftfreq(WINDOW, 1 / RATE)
    centres = np.geomspace(40, 4000, BANDS)
    half_band = (centres[1] / centres[0]) ** 0.5
    bins = [np.flatnonzero((frequency >= f / half_band) & (frequency < f * half_band))
            for f in centres]
    matrix = []
    for frame in range(duration * HZ + 1):
        start = round(frame * RATE / HZ)
        power = abs(np.fft.rfft(taper * padded[start:start + WINDOW])) ** 2
        interpolated = np.interp(centres, frequency, power)
        matrix.append([power[indices].max() if len(indices) else fallback
                       for indices, fallback in zip(bins, interpolated)])
    power = np.asarray(matrix)
    dynamic_range_db = 55
    levels_db = 10 * np.log10(np.maximum(power / power.max(), 1e-12))
    levels = np.rint(255 * np.clip(1 + levels_db / dynamic_range_db, 0, 1)).astype("u1")
    OUTPUT.write_text(json.dumps({
        "audioSha256": hashlib.sha256(AUDIO.read_bytes()).hexdigest(),
        "framesPerSecond": HZ, "bands": BANDS, "frequencyHz": [40, 4000],
        "dynamicRangeDb": dynamic_range_db, "durationSeconds": duration,
        "levels": base64.b64encode(levels.tobytes()).decode("ascii"),
    }, indent=2) + "\n")

if __name__ == "__main__":
    main()
