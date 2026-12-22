"""Create the original Mellow Time fireplace and crickets loops.

Run from any directory with Python 3, NumPy, and ffmpeg/libmp3lame installed.
Only assets/audio/fireplace.mp3 and assets/audio/night.mp3 are regenerated.
"""

from pathlib import Path
import subprocess

import numpy as np

RATE = 24_000
SECONDS = 48
SAMPLES = RATE * SECONDS
OUT = Path(__file__).resolve().parents[1] / "assets" / "audio"
F = np.fft.rfftfreq(SAMPLES, 1 / RATE)
T = np.arange(SAMPLES) / RATE


def band(samples, lo, hi, tilt=0):
    freq = F if samples.size == SAMPLES else np.fft.rfftfreq(samples.size, 1 / RATE)
    floor = np.maximum(freq, lo)
    shape = (freq / floor) ** 2 / (1 + (freq / hi) ** 6) * (floor / lo) ** -tilt
    result = np.fft.irfft(np.fft.rfft(samples) * shape, n=samples.size)
    return result / result.std()


def noise(rng, lo, hi, tilt=0):
    return band(rng.normal(size=SAMPLES), lo, hi, tilt)


def slow_motion(*cycles):
    return sum(mag * np.sin(2 * np.pi * n * T / SECONDS + phase)
               for n, phase, mag in cycles)


def add_event(destination, at, samples):
    start = round(at * RATE) % SAMPLES
    first = min(samples.size, SAMPLES - start)
    destination[start:start+first] += samples[:first]
    destination[:samples.size-first] += samples[first:]


def fire_loop():
    rng = np.random.default_rng(221101)
    movement = 0.91 + slow_motion((2, .4, .10), (5, 1.6, .05), (11, .9, .03))
    embers = movement * (0.0135 * noise(rng, 65, 390, .40)
                        + 0.0072 * noise(rng, 155, 890, .65))
    embers += 0.0042 * noise(rng, 440, 2020, .20)

    # Breaks in the flames punctuated by irregular, softer bursts from glowing wood.
    group_at = np.r_[rng.uniform(0, SECONDS), np.arange(1.5, SECONDS, 2.05)]
    group_at[1:] += rng.uniform(-.72, .72, size=len(group_at)-1)
    for at in group_at:
        counts = int(rng.choice([1, 2, 3, 4, 6], p=[.24, .28, .24, .19, .05]))
        t = at
        for _ in range(counts):
            t += rng.uniform(.038, .41 if counts < 4 else .19)
            length = rng.uniform(.032, .094)
            k = np.arange(round(length * RATE)) / RATE
            # Broad-band snap, wooden resonance, and very short soft tails. No pitched pop train.
            scratch = band(rng.normal(size=k.size), rng.uniform(180, 450), rng.uniform(1050, 2500))
            wood = band(rng.normal(size=k.size), rng.uniform(100, 170), rng.uniform(420, 700), .25)
            attack = np.sin(.5 * np.pi * np.minimum(k / rng.uniform(.0015, .0045), 1)) ** 2
            tail = np.sin(.5 * np.pi * np.minimum((length - k) / .009, 1)) ** 2
            event = attack * tail * (
                .65 * scratch * np.exp(-k / rng.uniform(.0040, .0090))
                + .55 * wood * np.exp(-k / rng.uniform(.011, .021))
            )
            add_event(embers, t, rng.uniform(.017, .052) * event)

    return finish(embers, rms=.0178, soft_peak=.083)


def cricket_syllable(rng, seconds, carrier, brightness):
    k = np.arange(round(seconds * RATE)) / RATE
    x = k / seconds
    attack = np.sin(.5 * np.pi * np.minimum(x / .21, 1)) ** 2
    release = (1 - x) ** 1.5
    grains = .86 + .14 * np.sin(2 * np.pi * rng.uniform(58, 99) * k + rng.uniform(0, 6))
    phase = 2 * np.pi * (carrier * k + rng.uniform(350, 850) * k**2
                         + 1.2 * k / seconds * np.sin(13 * k))
    scratch = band(rng.normal(size=k.size), carrier * .76, carrier * 1.33)
    body = (.61 * np.sin(phase)
            + .19 * np.sin(.914 * phase + .3)
            + .13 * np.sin(1.073 * phase - .9)
            + brightness * scratch)
    return grains * attack * release * body


def night_loop():
    rng = np.random.default_rng(221102)
    hush = .82 + slow_motion((2, .9, .12), (7, 2.0, .06))
    field = .0138 * hush * noise(rng, 165, 880, .55) + .0040 * noise(rng, 440, 1880, .45)
    field += .0021 * noise(rng, 1220, 2960, .30)

    # Two staggered nearby callers and a farther background caller, not an even metronome.
    callers = [
        (1.1, 4.7, 2610, .052, .115),
        (3.1, 6.3, 3000, .041, .099),
        (5.6, 5.4, 2290, .036, .132),
    ]
    for start, spacing, carrier, volume, beat in callers:
        for group in np.arange(start, SECONDS, spacing):
            if rng.random() < .13:
                continue
            onset = group + rng.uniform(-.84, .87)
            local_hz = carrier * rng.uniform(.978, 1.021)
            gain = volume * rng.uniform(.68, 1.18)
            for syllable in range(rng.integers(3, 7)):
                if syllable:
                    onset += beat * rng.uniform(.86, 1.19)
                chirp = cricket_syllable(rng, rng.uniform(.042, .079),
                                          local_hz + rng.uniform(-42, 42), .22)
                add_event(field, onset, gain * rng.uniform(.67, 1.13) * chirp)

    return finish(field, rms=.0158, soft_peak=.067)


def finish(signal, rms, soft_peak):
    signal -= signal.mean()
    signal *= rms / np.sqrt(np.mean(signal ** 2))
    return soft_peak * np.tanh(signal / soft_peak)


def encode(name, loop):
    samples = (np.clip(loop, -.9, .9) * 32767).round().astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
         "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
         "-map_metadata", "-1", "-codec:a", "libmp3lame", "-b:a", "40k",
         str(OUT / f"{name}.mp3")],
        input=samples, check=True,
    )


if __name__ == "__main__":
    encode("fireplace", fire_loop())
    encode("night", night_loop())
