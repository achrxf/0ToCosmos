# tiny expression builder over Blender shader math nodes
import bpy
class N:
    def __init__(s, nt, sock): s.nt, s.o = nt, sock
    def _m(s, op, b=None, c=None):
        n = s.nt.nodes.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate([s, b, c]):
            if v is None: continue
            if isinstance(v, N): s.nt.links.new(v.o, n.inputs[i])
            else: n.inputs[i].default_value = v
        return N(s.nt, n.outputs[0])
    def __add__(s, b): return s._m('ADD', b)
    __radd__ = __add__
    def __sub__(s, b): return s._m('SUBTRACT', b)
    def __rsub__(s, b): return N.const(s.nt, b)._m('SUBTRACT', s)
    def __mul__(s, b): return s._m('MULTIPLY', b)
    __rmul__ = __mul__
    def __truediv__(s, b): return s._m('DIVIDE', b)
    def __neg__(s): return s * -1
    def __pow__(s, b): return s._m('POWER', b)
    def cos(s): return s._m('COSINE')
    def sin(s): return s._m('SINE')
    def exp(s): return N.const(s.nt, 2.718281828)._m('POWER', s)
    def log(s): return s._m('LOGARITHM', 2.718281828)
    def max(s, b): return s._m('MAXIMUM', b)
    def min(s, b): return s._m('MINIMUM', b)
    def clamp(s): return s._m('MAXIMUM', 0.0)._m('MINIMUM', 1.0)
    def smooth(s, e0, e1):
        t = ((s - e0) / (e1 - e0)).clamp(); return t * t * (3 - 2 * t)
    @staticmethod
    def const(nt, v):
        n = nt.nodes.new('ShaderNodeValue'); n.outputs[0].default_value = v; return N(nt, n.outputs[0])
def atan2(y, x): return y._m('ARCTAN2', x)
def hypot(x, y): return ((x * x) + (y * y)) ** 0.5
def combine(nt, x, y, z):
    n = nt.nodes.new('ShaderNodeCombineXYZ')
    for i, v in enumerate([x, y, z]):
        if isinstance(v, N): nt.links.new(v.o, n.inputs[i])
        else: n.inputs[i].default_value = v
    return n.outputs[0]
def noise(nt, vec, scale, detail=4, rough=0.55, w=None):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = '3D'
    n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    nt.links.new(vec, n.inputs['Vector']); return N(nt, n.outputs['Fac'])
def voronoi(nt, vec, scale):
    n = nt.nodes.new('ShaderNodeTexVoronoi'); n.feature = 'F1'
    n.inputs['Scale'].default_value = scale; nt.links.new(vec, n.inputs['Vector']); return N(nt, n.outputs['Distance'])
def rgb(nt, r, g, b):
    n = nt.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = (r, g, b, 1); return n.outputs[0]
def scale_col(nt, col, f):
    n = nt.nodes.new('ShaderNodeVectorMath'); n.operation = 'SCALE'
    nt.links.new(col if not isinstance(col, N) else col.o, n.inputs[0])
    if isinstance(f, N): nt.links.new(f.o, n.inputs['Scale'])
    else: n.inputs['Scale'].default_value = f
    return n.outputs[0]
def addv(nt, a, b):
    n = nt.nodes.new('ShaderNodeVectorMath'); n.operation = 'ADD'; nt.links.new(a, n.inputs[0]); nt.links.new(b, n.inputs[1]); return n.outputs[0]
def setup_scene(res, samples=16):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = samples; sc.cycles.use_denoising = False
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; sc.view_settings.exposure = 0.2
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.0
    co = bpy.data.objects.new('c', cam); co.location = (0, 0, 3); sc.collection.objects.link(co); sc.camera = co
    return sc
def emission_plane(build):
    bpy.ops.mesh.primitive_plane_add(size=2); pl = bpy.context.object
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    x, y = N(nt, sep.outputs[0]), N(nt, sep.outputs[1])
    col = build(nt, x, y, tc.outputs['Object'])
    nt.links.new(col, em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs[0])
    pl.data.materials.append(m)
def render(sc, path):
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
