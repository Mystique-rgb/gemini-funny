"""Generate deterministic stereo cinema SFX track synced to the 62.0s stickman film."""
import math
import os
import wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
DUR = 62.0
N = int(SR * DUR)
rng = np.random.default_rng(101)

L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)


def add_stereo(t0: float, sig_l: np.ndarray, sig_r: np.ndarray | None = None, gain: float = 1.0):
    if sig_r is None:
        sig_r = sig_l
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    n = min(len(sig_l), N - i0)
    if n <= 0:
        return
    L[i0:i0 + n] += sig_l[:n] * gain
    R[i0:i0 + n] += sig_r[:n] * gain


def add_panned(t0: float, mono: np.ndarray, pan: float = 0.0, gain: float = 1.0):
    """pan in [-1, 1]"""
    theta = (pan + 1.0) * 0.25 * math.pi
    add_stereo(t0, mono * math.cos(theta), mono * math.sin(theta), gain=gain)


def bp(x, lo, hi, order=3):
    sos = butter(order, [max(20, lo), min(SR * 0.45, hi)], btype="bandpass", fs=SR, output="sos")
    return sosfilt(sos, x)


def lp(x, cutoff, order=3):
    sos = butter(order, min(SR * 0.45, cutoff), btype="lowpass", fs=SR, output="sos")
    return sosfilt(sos, x)


def hp(x, cutoff, order=3):
    sos = butter(order, max(20, cutoff), btype="highpass", fs=SR, output="sos")
    return sosfilt(sos, x)


def sub_drop(dur=1.4, f_start=95.0, f_end=26.0, punch=0.015):
    t = np.arange(int(dur * SR)) / SR
    freq = f_end + (f_start - f_end) * np.exp(-t * 6.5)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(1.0, t / max(0.002, punch)) * np.exp(-t * (3.2 / max(0.3, dur)))
    body = np.sin(phase) * env + 0.25 * np.sin(phase * 2.0) * np.exp(-t * 9.0)
    return body


def heartbeat(t0, gain=0.65):
    for dt, f0, amp in [(0.0, 68.0, 1.0), (0.22, 54.0, 0.72)]:
        t = np.arange(int(0.28 * SR)) / SR
        freq = 32.0 + (f0 - 32.0) * np.exp(-t * 18.0)
        sig = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.minimum(1.0, t / 0.012) * np.exp(-t * 14.0)
        add_panned(t0 + dt, sig, 0.0, gain * amp)


def crack_burst(t0, dur=0.35, gain=0.45, pan=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    sig = bp(noise, 1400, 6800) * np.exp(-t * 18.0)
    # Add sharp clicks
    for k in range(5):
        p = int((k * 0.035 + rng.uniform(0, 0.015)) * SR)
        if p + 200 < n:
            sig[p:p + 200] += bp(rng.standard_normal(200), 2200, 8000) * np.exp(-np.arange(200) / 35.0) * 1.4
    add_panned(t0, sig, pan, gain)


def chain_clink(t0, dur=0.5, gain=0.35, pan=0.0, pitch_scale=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for f, decay, a in [(1850, 14, 0.5), (2790, 18, 0.4), (4120, 22, 0.35), (5640, 28, 0.25)]:
        sig += np.sin(2 * np.pi * f * pitch_scale * t) * np.exp(-t * decay) * a
    sig += bp(rng.standard_normal(n), 2500, 9000) * np.exp(-t * 32.0) * 0.6
    add_panned(t0, sig, pan, gain)


def whoosh(t0, dur=0.75, f_lo=220, f_hi=2400, pan_start=-0.6, pan_end=0.6, gain=0.42):
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    env = np.sin(np.pi * u) ** 1.6
    noise = rng.standard_normal(n)
    # Two-band crossfade sweep
    low_b = bp(noise, f_lo, (f_lo + f_hi) * 0.45)
    high_b = bp(noise, (f_lo + f_hi) * 0.35, f_hi)
    sig = (low_b * (1 - u) + high_b * u) * env
    pan_curve = pan_start + (pan_end - pan_start) * u
    theta = (pan_curve + 1.0) * 0.25 * math.pi
    add_stereo(t0, sig * np.cos(theta), sig * np.sin(theta), gain)


def glass_shatter(t0, dur=1.4, count=26, gain=0.5):
    for _ in range(count):
        dt = rng.exponential(0.16)
        if dt > dur * 0.7:
            continue
        f = rng.uniform(2200, 8600)
        d = rng.uniform(0.12, 0.42)
        n = int(d * SR)
        t = np.arange(n) / SR
        ping = (
            np.sin(2 * np.pi * f * t)
            + 0.45 * np.sin(2 * np.pi * f * 1.414 * t)
            + 0.25 * np.sin(2 * np.pi * f * 2.13 * t)
        ) * np.exp(-t * rng.uniform(10, 24))
        add_panned(t0 + dt, ping, rng.uniform(-0.85, 0.85), gain * rng.uniform(0.12, 0.28))


def riser(t0, dur=2.8, f0=120.0, f1=1100.0, gain=0.32):
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    freq = f0 * ((f1 / f0) ** (u ** 1.6))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tonal = (np.sin(phase) + 0.35 * np.sin(phase * 1.5)) * (u ** 2.0) * np.exp(-np.maximum(0, u - 0.94) * 45)
    air = bp(rng.standard_normal(n), 400, 3800) * (u ** 2.4) * 0.45
    add_stereo(t0, tonal + air * 0.9, tonal + air * 1.1, gain)


def warm_pad(t0, dur=3.5, freqs=(146.83, 220.0, 293.66, 369.99, 440.0), gain=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    env = np.minimum(1.0, u / 0.22) * np.minimum(1.0, (1.0 - u) / 0.35)
    sig_l = np.zeros(n)
    sig_r = np.zeros(n)
    for i, f in enumerate(freqs):
        det = 1.0 + (i - 2) * 0.002
        sig_l += np.sin(2 * np.pi * f * t) / len(freqs)
        sig_r += np.sin(2 * np.pi * f * det * t + 0.4) / len(freqs)
    add_stereo(t0, sig_l * env, sig_r * env, gain)


# =============================================================================
# ACT I (0.0 - 8.8s): Cocoon Crack -> Impact Shatter -> Phoenix Rebirth
# =============================================================================
heartbeat(0.15, 0.55)
heartbeat(1.05, 0.65)
heartbeat(2.05, 0.78)
crack_burst(0.85, 0.3, 0.32, -0.25)
crack_burst(1.70, 0.45, 0.55, 0.2)
riser(1.40, 1.65, 95.0, 620.0, 0.28)

# 3.10s: Cocoon Shatter Explosion!
add_panned(3.10, sub_drop(1.6, 110.0, 26.0, 0.01), 0.0, 0.95)
crack_burst(3.10, 0.7, 0.72, 0.0)
glass_shatter(3.12, 1.2, 18, 0.38)
chain_clink(3.18, 0.7, 0.42, -0.5, 0.9)
chain_clink(3.26, 0.7, 0.42, 0.55, 1.15)

# 4.90s: Phoenix Fire Halo & Nirvana
whoosh(4.65, 1.25, 180, 2600, -0.8, 0.8, 0.55)
add_panned(4.90, sub_drop(1.1, 88.0, 30.0), 0.0, 0.68)
warm_pad(4.95, 3.4, (146.83, 220.0, 293.66, 440.0), 0.18)

# =============================================================================
# ACT II (8.8 - 22.8s): Steep Chained Climb -> Chain Break -> Cliff Leap
# =============================================================================
for idx, ts in enumerate([9.20, 10.60, 12.00, 13.65, 15.05]):
    pan = -0.35 + (idx % 2) * 0.25
    chain_clink(ts, 0.45, 0.28, pan, 0.8 + idx * 0.05)
    add_panned(ts + 0.04, sub_drop(0.28, 72.0, 34.0), pan, 0.34)

riser(16.20, 2.25, 130.0, 740.0, 0.24)
# Chains snapping!
chain_clink(18.55, 0.65, 0.58, -0.55, 1.25)
crack_burst(18.55, 0.3, 0.45, -0.4)
chain_clink(19.35, 0.65, 0.62, 0.45, 1.40)
crack_burst(19.35, 0.3, 0.48, 0.4)
chain_clink(20.15, 0.75, 0.68, 0.0, 1.55)
add_panned(20.15, sub_drop(0.7, 92.0, 32.0), 0.0, 0.55)
# Leap over abyss
whoosh(20.75, 0.95, 240, 3100, -0.7, 0.7, 0.52)
add_panned(21.95, sub_drop(0.55, 80.0, 30.0), 0.15, 0.48)

# =============================================================================
# ACT III (22.8 - 29.8s): Glacial Blizzard Lonely Walk
# =============================================================================
n_wind = int(7.2 * SR)
tw = np.arange(n_wind) / SR
wind_env = np.minimum(1.0, tw / 0.8) * np.minimum(1.0, (7.2 - tw) / 0.9)
mod_l = 0.65 + 0.35 * np.sin(2 * np.pi * 0.28 * tw)
mod_r = 0.65 + 0.35 * np.sin(2 * np.pi * 0.33 * tw + 1.4)
wl = bp(rng.standard_normal(n_wind), 280, 1150, order=2) * mod_l * wind_env
wr = bp(rng.standard_normal(n_wind), 310, 1280, order=2) * mod_r * wind_env
add_stereo(22.70, wl, wr, 0.20)

for ts in [24.0, 25.4, 26.8, 28.2]:
    t_s = np.arange(int(0.18 * SR)) / SR
    step = bp(rng.standard_normal(len(t_s)), 350, 1800) * np.exp(-t_s * 28.0)
    add_panned(ts, step, 0.0, 0.24)

# =============================================================================
# ACT IV (29.8 - 41.4s): Crimson Spotlight Siege -> Radiant Shield Shatter
# =============================================================================
for i, ts in enumerate([29.95, 30.35, 30.75, 31.15]):
    pan = -0.65 + i * 0.43
    add_panned(ts, sub_drop(0.32, 95.0, 38.0), pan, 0.42)
    crack_burst(ts, 0.12, 0.25, pan)

# Arrow volley
for i in range(10):
    ts = 31.8 + i * 0.32
    p0 = -0.85 if i % 2 == 0 else 0.85
    whoosh(ts, 0.36, 900, 4800, p0, -p0 * 0.2, 0.30)

# 36.50s: Become Your Own Light Shockwave!
add_panned(36.50, sub_drop(1.5, 105.0, 28.0), 0.0, 0.88)
glass_shatter(36.52, 1.8, 34, 0.55)
warm_pad(36.60, 4.4, (146.83, 220.0, 293.66, 369.99, 587.33), 0.24)

# =============================================================================
# ACT V (41.4 - 55.2s): 100 Falls -> 101 Forge -> Nuclear Stand-Up
# =============================================================================
for ts, g in [(42.20, 0.52), (43.30, 0.60), (44.40, 0.70), (45.50, 0.88)]:
    add_panned(ts, sub_drop(0.75, 98.0, 27.0), 0.0, g)
    crack_burst(ts, 0.35, g * 0.65, rng.uniform(-0.3, 0.3))

heartbeat(46.50, 0.62)
heartbeat(47.55, 0.72)
heartbeat(48.55, 0.82)
riser(47.20, 2.75, 110.0, 1050.0, 0.36)

# 50.00s: 101 Forge Boom
add_panned(50.00, sub_drop(1.3, 105.0, 28.0), 0.0, 0.85)
chain_clink(50.00, 1.1, 0.60, 0.0, 0.65)
crack_burst(50.05, 0.5, 0.5, 0.0)

# 52.0 - 52.95s: Suction riser before stand-up
riser(51.90, 1.05, 160.0, 1400.0, 0.38)

# 53.00s: STAND UP Impact Drop!
add_panned(53.00, sub_drop(2.0, 125.0, 24.0, 0.008), 0.0, 1.05)
crack_burst(53.00, 0.9, 0.82, 0.0)
glass_shatter(53.04, 1.4, 24, 0.45)
warm_pad(53.10, 2.5, (146.83, 293.66, 440.0, 587.33), 0.25)

# =============================================================================
# ACT VI (55.2 - 62.0s): Comet Charge -> Sky-Dome Shatter -> Golden Dawn
# =============================================================================
whoosh(55.60, 1.6, 220, 2600, -0.7, 0.7, 0.45)
riser(56.40, 2.55, 150.0, 1500.0, 0.40)

# 59.00s: Shatter the Dark Sky-Dome!
add_panned(59.00, sub_drop(2.2, 120.0, 25.0, 0.008), 0.0, 1.0)
glass_shatter(59.02, 2.2, 42, 0.62)
crack_burst(59.00, 0.8, 0.70, 0.0)
warm_pad(59.05, 2.9, (146.83, 220.0, 293.66, 369.99, 440.0, 587.33), 0.30)

# Gentle mastering: soft-clip & normalize to -1.5 dBFS
stereo = np.stack([L, R], axis=1)
peak = np.max(np.abs(stereo)) + 1e-9
stereo = np.tanh(stereo / max(1.0, peak * 0.72) * 1.15)
stereo /= (np.max(np.abs(stereo)) + 1e-9)
stereo *= 0.84  # -1.5 dBFS headroom

# Fade last 0.35s cleanly to zero
fade_n = int(0.35 * SR)
stereo[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)[:, None]

pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
out_path = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx_cinematic.wav")
os.makedirs(os.path.dirname(out_path), exist_ok=True)
with wave.open(out_path, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())

print(f"Wrote {out_path}: {DUR}s, {SR}Hz stereo, {os.path.getsize(out_path)} bytes")
