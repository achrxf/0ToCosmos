import sys, os; sys.path.insert(0, os.getcwd())
from nodes import *
out, arms, pitch, bar, seed, res = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), int(sys.argv[6])
sc = setup_scene(res, 24)
def build(nt, x, y, vec):
    r = hypot(x, y); a = atan2(y, x)
    sv = lambda k: combine(nt, x * k, y * k, seed)
    warp = (noise(nt, sv(1.0), 3.0, 3) - 0.5) * 1.4
    rb = r.max(0.02)
    # a barred galaxy's arms start from the bar ends
    rarm = (rb * rb + bar * 0.02) ** 0.5 if bar > 0 else rb
    phase = (a - rarm.log() / pitch) * arms + warp
    arm = (phase.cos() * 0.5 + 0.5) ** 9.0 + ((phase * 2 + warp * 2).cos() * 0.5 + 0.5) ** 10.0 * 0.25
    disc = (r * (-1 / 0.27)).exp()
    rr = hypot(x / (1 + bar * 1.5), y * (1 + bar * 0.9))
    core = ((rr / 0.06) ** 1.3 * -1).exp() * 3.0 + (rr * (-1 / 0.15)).exp() * 0.45
    clump = noise(nt, sv(1.0), 18.0, 6, 0.6)
    fine = noise(nt, sv(1.0), 90.0, 3, 0.5)
    dust = (((phase - 1.25).cos() * 0.5 + 0.5) ** 16.0) * r.smooth(0.05, 0.16) * (fine * 1.2 + 0.1) * 0.9
    young = arm * disc * ((clump - 0.35).max(0.0) * 6.0 + 0.2)
    old = disc * 0.22 + core
    knot = (0.12 - voronoi(nt, sv(1.0), 34.0)).max(0.0) * 40.0 * arm * disc * r.smooth(0.1, 0.25)
    sparkle = (fine.smooth(0.74, 0.9)) * (arm + 0.15) * disc * 2.2
    fade = 1 - r.smooth(0.6, 1.0)
    keep = (1 - dust.min(0.85)) * fade
    c = addv(nt, scale_col(nt, rgb(nt, 1.0, 0.8, 0.55), old * keep), scale_col(nt, rgb(nt, 0.55, 0.72, 1.0), (young * 1.5 + sparkle) * keep))
    c = addv(nt, c, scale_col(nt, rgb(nt, 1.0, 0.35, 0.6), knot * keep))
    return c
emission_plane(build)
render(sc, os.path.abspath(out))
