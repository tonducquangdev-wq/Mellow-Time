"""Generate the original Mellow Time music loops with NumPy and FFmpeg.

All note patterns and waveforms are synthesized locally. No samples or
third-party music are used. Run: python scripts/generate-music.py
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import wave

import numpy as np

RATE = 24_000
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
OUT.mkdir(parents=True, exist_ok=True)
TAU = 2 * np.pi


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def times(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def put(track, seconds, signal):
    """Write event tails across the loop boundary instead of cutting them off."""
    offset = round(seconds * RATE)
    track[(offset + np.arange(len(signal))) % len(track)] += signal


def tone(midi, style, rng):
    f = hz(midi)
    duration, attack, decay, partials = {
        'felt': (2.5, .010, 1.9, [1, .29, .15, .060, .026, .014]),
        'nylon': (2.05, .004, 2.4, [1, .48, .22, .12, .055, .018]),
        'keys': (2.4, .018, 1.8, [1, .39, .14, .035]),
        'bass': (1.05, .038, 3.1, [1, .16, .027]),
    }[style]
    t = times(duration)
    sample = np.zeros_like(t)
    for harmonic, amplitude in enumerate(partials, 1):
        frequency = f * harmonic * (1 + (.0001 if style == 'felt' else 0) * harmonic**2)
        phase = rng.uniform(0, TAU)
        fade = np.exp(-t * (decay + harmonic * .29))
        sample += amplitude * np.sin(TAU * frequency * t + phase) * fade
        if style in ('felt', 'keys') and harmonic <= 3:
            sample += .19 * amplitude * np.sin(TAU * (frequency + .52 * harmonic) * t + phase * .93) * fade
    env = np.minimum(1, t / attack)**2 * np.clip((duration - t) / .11, 0, 1)
    if style in ('felt', 'nylon'):
        # Quiet felt or fingertip transient, limited to a few milliseconds.
        body = np.sin(TAU * (210 if style == 'felt' else 355) * t) + .10 * rng.normal(size=t.size)
        sample += .056 * body * np.exp(-t * (44 if style == 'felt' else 61))
    return sample * env


def echo(track, taps):
    dry = track.copy()
    for delay, gain in taps:
        track += gain * np.roll(dry, round(delay * RATE))


def felt_piano():
    rng = np.random.default_rng(226)
    beat = 60 / 72
    track = np.zeros(round(beat * 32 * RATE))
    progression = [
        (48, (55, 59, 64, 67)), (45, (52, 55, 60, 64)),
        (41, (53, 57, 60, 64)), (43, (55, 57, 62, 67)),
        (48, (55, 59, 64, 69)), (45, (52, 55, 60, 67)),
        (41, (53, 57, 60, 65)), (43, (55, 59, 62, 67)),
    ]
    for bar, (bass, notes) in enumerate(progression):
        start = 4 * bar
        put(track, beat * start, .44 * tone(bass, 'felt', rng))
        pattern = [0, 1, 2, 1, 3, 2, 1, 2]
        for step, pitch in enumerate(pattern):
            when = beat * (start + step * .5 + rng.uniform(.003, .028))
            volume = rng.uniform(.36, .55) * ([1, .67, .84, .71, 1, .72, .8, .64][step])
            put(track, when, volume * tone(notes[pitch], 'felt', rng))
    echo(track, [(.079, .10), (.154, .13), (.283, .062), (.442, .042)])
    return track


def nylon_guitar():
    rng = np.random.default_rng(227)
    beat = 60 / 76
    track = np.zeros(round(beat * 32 * RATE))
    shapes = [
        (45, 52, 57, 60, 64), (40, 52, 55, 59, 64),
        (41, 53, 57, 60, 64), (48, 55, 60, 62, 64),
        (45, 52, 55, 60, 64), (40, 52, 55, 59, 67),
        (41, 53, 57, 60, 65), (43, 50, 55, 59, 62),
    ]
    pattern = [(0, 0), (.51, 2), (1.0, 3), (1.51, 4),
               (2.02, 1), (2.5, 3), (3.05, 2), (3.56, 4)]
    for bar, shape in enumerate(shapes):
        for i, (offset, string) in enumerate(pattern):
            when = (bar * 4 + offset + rng.uniform(0, .018)) * beat
            velocity = rng.uniform(.45, .61) * (1 if i in (0, 4) else .76)
            put(track, when, velocity * tone(shape[string], 'nylon', rng))
    echo(track, [(.049, .16), (.125, .11), (.219, .050), (.361, .031)])
    return track


def soft_lofi():
    rng = np.random.default_rng(228)
    beat = 60 / 70
    track = np.zeros(round(beat * 32 * RATE))
    shapes = [
        (45, (55, 59, 60, 64)), (43, (53, 57, 59, 62)),
        (41, (52, 55, 57, 60)), (40, (55, 57, 62, 64)),
    ] * 2
    for bar, (bass, chord) in enumerate(shapes):
        for b in [0, 2.56]:
            for i, note in enumerate(chord):
                put(track, (bar * 4 + b + i * .036) * beat, rng.uniform(.12, .21) * tone(note, 'keys', rng))
        for off, pitch in [(0, bass), (1.63, bass + 12), (2.55, bass), (3.55, bass + 7)]:
            put(track, (bar * 4 + off) * beat, .33 * tone(pitch, 'bass', rng))
        for off in [0, 2.56]:
            t = times(.26)
            kick = np.sin(TAU*(48*t + 34*(1-np.exp(-27*t))/27)) * np.exp(-15*t)
            put(track, (bar * 4 + off) * beat, .22 * kick * np.minimum(1, t/.009))
        # Soft brushed taps: low-passed noise, no sharp cymbals.
        for off in [1.12, 3.12]:
            t = times(.15)
            white = rng.normal(size=len(t))
            spectrum = np.fft.rfft(white)
            f = np.fft.rfftfreq(len(t), 1/RATE)
            spectrum *= np.minimum(f / 160, 1) ** 2 / (1 + (f / 1300) ** 6)
            brush = np.fft.irfft(spectrum, n=len(t))
            brush *= np.minimum(1, t/.018) * np.exp(-15*t)
            put(track, (bar*4 + off) * beat, .17 * brush)
    echo(track, [(.141, .12), (.297, .054)])
    return track


def airy_pads():
    rng = np.random.default_rng(229)
    span = 32
    track = np.zeros(span * RATE)
    shapes = [
        (48, 55, 59, 64, 67), (45, 52, 55, 60, 64),
        (41, 53, 57, 60, 64), (43, 55, 57, 62, 67),
    ]
    for i, chord in enumerate(shapes):
        length = 13.5
        t = times(length)
        for j, note in enumerate(chord):
            fundamental = hz(note)
            env = np.sin(np.pi * t / length)**2
            amp = .70 + .30 * np.sin(TAU * (.11 + j*.023) * t + i*.9)
            phase = rng.uniform(0,TAU)
            vibrato = .08 * np.sin(TAU * (.19+j*.01) * t)
            voice = np.sin(TAU * fundamental * t + phase + vibrato)
            voice += .49*np.sin(TAU*(fundamental + .56)*t + phase*.7)
            voice += .17*np.sin(TAU*fundamental*2*t + phase + vibrato*.8)
            voice += .041*np.sin(TAU*fundamental*3*t + phase)
            put(track, i*8 - 2.75 + j*.22, env * amp * voice * (.45 if j == 0 else .26))
    echo(track, [(.187,.11), (.389,.10), (.642,.068), (1.061,.039)])
    return track


def encode(name, track, level):
    track = track - track.mean()
    track *= level / np.sqrt(np.mean(track**2))
    # Leave extra headroom for simultaneous music and environmental layers.
    track /= max(1, np.max(np.abs(track)) / .5)
    with TemporaryDirectory() as temp:
        path = Path(temp) / 'music.wav'
        with wave.open(str(path), 'wb') as handle:
            handle.setparams((1, 2, RATE, 0, 'NONE', ''))
            handle.writeframes((track * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-c:a','libmp3lame',
                        '-b:a','48k',str(OUT/f'{name}.mp3')], check=True)


if __name__ == '__main__':
    for name, generate, rms in [
        ('piano', felt_piano, .039), ('guitar', nylon_guitar, .039),
        ('lofi', soft_lofi, .037), ('ambient', airy_pads, .036),
    ]:
        encode(name, generate(), rms)
