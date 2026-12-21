"""Deterministic original sound assets. Requires Python, NumPy and ffmpeg.

Run with --extended-only to regenerate the five new loops without rewriting
the original sounds. Without arguments, regenerate the full catalog.
"""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import wave
import numpy as np

RATE = 24000
DURATION = 16
OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(726)
t = np.arange(DURATION * RATE) / RATE
freq = np.fft.rfftfreq(len(t), 1 / RATE)

def band(lo, hi):
    spectrum = np.fft.rfft(rng.normal(size=len(t)))
    shape = (freq / np.maximum(freq, lo)) ** 2 / (1 + (freq / hi) ** 4)
    noise = np.fft.irfft(spectrum * shape, n=len(t))
    return noise / np.std(noise)

def chirp(x, hz, slope, gain):
    k = np.arange(int(.14 * RATE)) / RATE
    i = int(x * RATE)
    return i, np.sin(2 * np.pi * (hz * k + slope * k * k)) * np.sin(np.pi * k / .14)**2 * gain

def pop(canvas, at, length, hz, gain, fall):
    i = int(at * RATE)
    k = np.arange(int(length * RATE)) / RATE
    wavelet = (np.sin(2*np.pi*hz*k) + .38*rng.normal(size=len(k))) * np.exp(-fall*k)
    wavelet *= np.minimum(1, k / .002)
    canvas[i:i+len(k)] += gain*wavelet

rain = .036*band(180,4400) + .013*band(180,750)
for n in range(140):
    pop(rain, rng.uniform(.1,DURATION-.15), .027, rng.uniform(650,2100), rng.uniform(.018,.065), 165)

ocean = .022*band(38,190)
swells = .22 + .78*(.5 + .5*np.sin(2*np.pi*3*t/DURATION))**2
ocean += .065 * swells * band(70,1600)

forest = .024*band(75,1050) * (.82 + .18*np.sin(2*np.pi*t/DURATION))
for start, hz in [(1,1600),(1.18,1970),(4.2,2170),(7.4,1490),(7.56,1730),(10.7,1900),(13.6,1530)]:
    i,bird=chirp(start,hz,1200,.075)
    forest[i:i+len(bird)] += bird

fire = .012*band(49,520)
for n in range(67):
    pop(fire, rng.uniform(.1,DURATION-.2), .044, rng.uniform(105,1100), rng.uniform(.028,.16), 103)

def wav(path, signal):
    with wave.open(str(path),'wb') as handle:
        handle.setparams((1, 2, RATE, 0, 'NONE', ''))
        handle.writeframes((np.clip(signal,-.85,.85)*32767).astype('<i2').tobytes())

def write_original():
    with TemporaryDirectory() as temp:
        source = Path(temp)/'loop.wav'
        for name,signal in [('rain',rain),('forest',forest),('ocean',ocean),('fireplace',fire)]:
            fade = np.sin(np.linspace(0,np.pi/2,int(.015*RATE)))**2
            signal[:len(fade)] *= fade
            signal[-len(fade):] *= fade[::-1]
            wav(source,signal)
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(source),'-codec:a','libmp3lame',
                            '-b:a','48k',str(OUT/f'{name}.mp3')],check=True)

    a = np.zeros(int(.9*RATE))
    for onset,hz,volume in [(0,659.25,.22),(.19,880,.20)]:
        i = int(onset*RATE)
        k = np.arange(int(.57*RATE))/RATE
        env = np.minimum(1,k/.015)*np.exp(-6*k)*np.minimum(1,(.57-k)/.1)
        a[i:i+len(k)] += volume * np.sin(2*np.pi*hz*k) * env
    wav(OUT/'complete.wav',a)


def write_extended():
    # An independent seed keeps all previous recordings reproducible as before.
    source_rng = np.random.default_rng(131204)

    def noise(low, high, tilt=0):
        source = np.fft.rfft(source_rng.normal(size=len(t)))
        base = np.maximum(freq, low)
        shape = ((freq / base) ** 2 / (1 + (freq / high) ** 5)
                 * (np.maximum(base / low, 1.0) ** -tilt))
        signal = np.fft.irfft(source * shape, n=len(t))
        return signal / signal.std()

    def bed_pulse(rate, phase=0):
        return .5 + .5 * np.sin(2*np.pi*rate*t/DURATION + phase)

    def pulse(canvas, at, length, hz, bend, gain):
        i = round(at * RATE)
        k = np.arange(round(length * RATE)) / RATE
        env = np.sin(np.pi*k/length) ** 2
        data = np.sin(2*np.pi*(hz*k + bend*k*k)) * env
        # Wrap sounds at loop edges rather than truncating a pulse mid-note.
        np.add.at(canvas, (i+np.arange(len(k))) % len(t), gain * data)

    # Fine water fizz, with many quiet resonant bubbles at different rates.
    stream = .64 * noise(230, 3600, .45) + .36 * noise(1050, 5600, .1)
    stream *= .82 + .18 * bed_pulse(5, .5)
    for _ in range(180):
        rate = source_rng.uniform(.014,.043)
        pulse(stream, source_rng.uniform(0,DURATION), rate,
              source_rng.uniform(370,1650), source_rng.uniform(-4900,-620),
              source_rng.uniform(.12,.73))

    # Irregular slow gusts, without a sharp high-frequency whistle.
    gust = .31 + .39 * bed_pulse(2,.15)**2 + .3 * bed_pulse(3,1.7)**3
    wind = gust * (.72 * noise(75, 690, .65) + .28 * noise(202, 1180, .85))
    wind += .19 * noise(50, 285, .34)

    # Quiet rain backdrop and two soft, far-off rumbles, not dramatic claps.
    thunder = .22 * noise(200, 2700, .36) + .095 * noise(730, 3800)
    rumble = .86 * noise(40, 285, .68) + .14 * noise(110, 480, .62)
    for onset, rise, fall, gain in [(2.3,.51,1.93,1.09), (10.4, .45, 1.32,.77)]:
        age = (t - onset) % DURATION
        envelope = np.minimum(1, age/rise)**2 * np.exp(-np.maximum(0,age-rise)/fall)
        # Smoothly remove the quiet tail where the envelope wraps.
        envelope *= np.minimum(1,(DURATION-age)/.15)
        thunder += gain * rumble * envelope

    # Stabilized Brownian spectrum: 1/f amplitude above a gentle low cutoff.
    brown = noise(45, 1750, 1.0)

    # Several overlapping sets of short cricket trill syllables, over night air.
    night = .27 * noise(210, 1700, .68) + .075 * noise(950, 2800, .27)
    for start, hz, beat, gain in [
        (.63,3050,.098,.68),(2.91,3750,.083,.62),(5.18,3160,.104,.72),
        (7.57,2910,.094,.69),(8.43,3850,.09,.56),(10.85,3300,.093,.75),
        (13.4,2960,.11,.72),(15.47,3580,.087,.57),
    ]:
        for n in range(source_rng.integers(4, 7)):
            jitter = source_rng.uniform(-.008,.008)
            pulse(night,start+n*beat+jitter,.052,hz+source_rng.uniform(-65,65),
                  source_rng.uniform(-420,310),gain*source_rng.uniform(.78,1.05))

    with TemporaryDirectory() as temp:
        source = Path(temp) / 'loop.wav'
        for name,signal,rms in [
            ('stream',stream,.028),('wind',wind,.024),('thunder',thunder,.024),
            ('brown',brown,.028),('night',night,.023),
        ]:
            signal *= rms / np.sqrt(np.mean(signal**2))
            # A 4 ms endpoint taper avoids clicks even on players that ignore LAME trimming.
            fade = np.sin(np.linspace(0,np.pi/2,round(.004*RATE)))**2
            signal[:len(fade)] *= fade
            signal[-len(fade):] *= fade[::-1]
            wav(source,signal)
            subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(source),'-codec:a','libmp3lame',
                            '-b:a','40k',str(OUT/f'{name}.mp3')],check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--extended-only', action='store_true')
    args = parser.parse_args()
    if not args.extended_only:
        write_original()
    write_extended()
