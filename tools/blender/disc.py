import sys, os; sys.path.insert(0, os.getcwd())
from nodes import *
out, res = sys.argv[1], int(sys.argv[2])
sc = setup_scene(res, 24)
def build(nt, x, y, vec):
    r = hypot(x, y); a = atan2(y, x)
    # polar coordinates, stretched along the orbit so the noise becomes streaks
    rl = r.log()
    p = combine(nt, (a * 1.0).cos() * 1.2 + rl * 0.0, (a * 1.0).sin() * 1.2, rl * 9.0)
    streak = noise(nt, p, 2.4, 8, 0.62)
    p2 = combine(nt, (a + rl * 1.6).cos() * 3.0, (a + rl * 1.6).sin() * 3.0, rl * 22.0)
    fine = noise(nt, p2, 2.0, 6, 0.6)
    inner = r.smooth(0.27, 0.33)
    outer = 1 - r.smooth(0.62, 0.98)
    heat = ((r - 0.3) / 0.6).clamp()
    bright = (1 - heat) ** 2.2 * 2.6 + 0.12
    den = (streak - 0.25).max(0.0) * 1.9 * (fine * 0.8 + 0.6)
    k = den * bright * inner * outer
    white = rgb(nt, 1.0, 0.93, 0.8); orange = rgb(nt, 1.0, 0.5, 0.18); red = rgb(nt, 0.7, 0.16, 0.08)
    mix1 = nt.nodes.new('ShaderNodeMix'); mix1.data_type = 'RGBA'; nt.links.new(heat.smooth(0.0, 0.45).o, mix1.inputs['Factor']); nt.links.new(white, mix1.inputs['A']); nt.links.new(orange, mix1.inputs['B'])
    mix2 = nt.nodes.new('ShaderNodeMix'); mix2.data_type = 'RGBA'; nt.links.new(heat.smooth(0.4, 1.0).o, mix2.inputs['Factor']); nt.links.new(mix1.outputs['Result'], mix2.inputs['A']); nt.links.new(red, mix2.inputs['B'])
    return scale_col(nt, mix2.outputs['Result'], k)
emission_plane(build)
render(sc, os.path.abspath(out))
