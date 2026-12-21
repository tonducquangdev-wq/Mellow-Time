"""Deterministic original sound assets. Requires Python, NumPy and ffmpeg."""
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
