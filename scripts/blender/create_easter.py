"""The easter egg behind the room and the silver hoverboard inside it. Builds assets/blender/easter.blend and
public/models/easter.glb, which the viewer loads with the outside (the pieces are not merged into it: the viewer
places and moves them).

- `EasterEgg_Spot` (three.js ground point behind the room's back corner, where the egg stands; `egg` [height, radius],
  `kicks`, `cut` [middle angle, zigzag size, teeth] of the line it breaks along).
- `EasterLibrary` holds the parts at the origin, each with its origin on its base:
  - `EasterEgg`: an egg lathed round Blender Z (wider at the bottom), UVs u round it and v up it. Its material
    `EasterEggShell` is repainted by the viewer (the easter pattern and the cracks on one canvas).
  - `EasterShell_Bottom` / `EasterShell_Top`: the two halves it breaks into along the zigzag `cut`, the same outside
    (same UVs) with a white inside (`EasterEggInside`) and a rim between them.
  - `SilverHoverboard`: the silver board, nose towards -Y (three.js +Z), origin on the middle of the deck's top, the
    same size and foot marks as the Christmas board (`Hoverboard_Foot_front|back`), so the rider stands the same. A
    faceted deck with pointed ends (`SilverDeck` on top, UVs from above for the circuit the viewer paints; `SilverBelly`
    underneath), a thin cyan line round its edge (`SilverNeon`) and four small glowing rings underneath
    (`SilverJet`, middles at `Hoverboard_Jet_<i>`).

Run: blender --background --factory-startup --python-exit-code 1 --python scripts/blender/create_easter.py [-- --replace-generated]
"""
import argparse
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import create_room as room
from create_outside import GROUND_Z

ROOT = Path(__file__).resolve().parents[2]
BLEND = ROOT / 'assets' / 'blender' / 'easter.blend'
GLB = ROOT / 'public' / 'models' / 'easter.glb'

# three.js ground point (x, z) behind the room's back corner (its outside corner is at -3.08, -3.08): the walls hide it
# from the game's camera, which looks from +X +Z.
SPOT = (-3.75, -3.75)
EGG = {'height': 0.75, 'radius': 0.275, 'bulge': 0.13, 'rings': 20, 'segments': 28}
# The line it breaks along: an angle from the bottom (rad) and a zigzag of `teeth` crests round it, `size` rad high.
CUT = {'middle': 1.72, 'size': 0.16, 'teeth': 7}
SHELL_THICK = 0.05          # the halves' inside is the outside scaled this much towards the egg's middle
KICKS = 5
BOARD = {'length': 1.4, 'width': 0.5, 'thick': 0.06, 'kick': 0.05, 'feet': 0.33, 'flat': 0.36, 'tip': 0.42,
         'line': 0.012, 'under': 0.035, 'jets': [(0.13, 0.43), (-0.13, 0.43), (0.13, -0.43), (-0.13, -0.43)],
         'jet': 0.05, 'jetDepth': 0.012}


def egg_point(theta, phi):
    """A point on the egg's surface: `theta` from the bottom (0) to the top (pi), `phi` round it."""
    h, r, a = EGG['height'], EGG['radius'], EGG['bulge']
    radius = r * math.sin(theta) * (1 + a * math.cos(theta))
    return Vector((math.sin(phi) * radius, -math.cos(phi) * radius, h / 2 * (1 - math.cos(theta))))


def cut_theta(phi):
    """Where the egg breaks at `phi`: a zigzag round the middle."""
    wave = (phi / math.tau * CUT['teeth']) % 1
    return CUT['middle'] + CUT['size'] * (abs(wave * 2 - 1) * 2 - 1)


def uv_of(point, phi):
    return (phi / math.tau, point.z / EGG['height'])


def sheet(bm, uv, rows, phis, mat, flip=False, inside=False):
    """Quads between consecutive rows of points (each row: one point per column `phis`, the last column wrapping to the
    first). Outside faces get the egg's UVs."""
    columns = len(phis)
    centre = Vector((0, 0, EGG['height'] / 2))
    verts = []
    for row in rows:
        moved = [centre + (point - centre) * (1 - SHELL_THICK) if inside else point for point in row]
        if max((p - moved[0]).length for p in moved) < 1e-7:
            # A pole: one vertex shared by the whole row.
            pole = bm.verts.new(moved[0])
            verts.append([pole] * len(moved))
        else:
            verts.append([bm.verts.new(p) for p in moved])
    faces = []
    for r in range(len(rows) - 1):
        for c in range(columns):
            n = (c + 1) % columns
            quad = [verts[r][c], verts[r][n], verts[r + 1][n], verts[r + 1][c]]
            corners = [(r, c, phis[c]), (r, n, phis[c] + (phis[n] - phis[c]) % math.tau), (r + 1, n, phis[c] + (phis[n] - phis[c]) % math.tau), (r + 1, c, phis[c])]
            if flip:
                quad.reverse()
                corners.reverse()
            # At a pole the quad's two pole corners are one vertex: keep a triangle.
            keep = [k for k in range(4) if quad[k] is not quad[(k + 1) % 4]]
            quad = [quad[k] for k in keep]
            corners = [corners[k] for k in keep]
            if len(quad) < 3:
                continue
            try:
                face = bm.faces.new(quad)
            except ValueError:
                continue
            face.material_index = mat
            face.smooth = True
            for loop, (rr, cc, phi) in zip(face.loops, corners):
                loop[uv].uv = uv_of(rows[rr][cc], phi)
            faces.append(face)
    return verts, faces


def egg_mesh(name, mats):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    segments, count = EGG['segments'], EGG['rings']
    phis = [k / segments * math.tau for k in range(segments)]
    rows = [[egg_point(math.pi * k / count, phi) for phi in phis] for k in range(count + 1)]
    sheet(bm, uv, rows, phis, 0, flip=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return finish(name, bm, mats)


def shell_mesh(name, top, mats):
    """One half: its outside, its inside and the rim along the zigzag between them."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    segments = 48
    phis = [k / segments * math.tau for k in range(segments)]
    steps = 7
    rows = []
    for k in range(steps + 1):
        row = []
        for phi in phis:
            edge = cut_theta(phi)
            theta = edge + (math.pi - edge) * k / steps if top else edge * k / steps
            row.append(egg_point(theta, phi))
        rows.append(row)
    outer, _ = sheet(bm, uv, rows, phis, 0, flip=not top)
    inner, _ = sheet(bm, uv, rows, phis, 1, flip=top, inside=True)
    rim = 0
    for c in range(segments):
        n = (c + 1) % segments
        quad = [outer[rim][c], outer[rim][n], inner[rim][n], inner[rim][c]]
        if not top:
            quad.reverse()
        try:
            face = bm.faces.new(quad)
        except ValueError:
            continue
        face.material_index = 1
        for loop in face.loops:
            loop[uv].uv = (0.5, 0.5)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return finish(name, bm, mats, recalc=False)


def board_mesh(name, mats):
    """The deck: rows across from nose to tail, each with the top's edge, the neon line's lower edge and the narrower
    bottom edge, so the sides lean in (facets) under a thin glowing line."""
    b = BOARD
    half, width, thick = b['length'] / 2, b['width'] / 2, b['thick']

    def top(y):
        past = max(0.0, abs(y) - (b['feet'] + 0.08)) / (half - b['feet'] - 0.08)
        return b['kick'] * past ** 2

    def side(y):
        """Half width at y: straight in the middle, cut in to a point at both ends (the point itself blunted)."""
        out = max(0.0, abs(y) - b['flat']) / (half - b['flat'])
        return width * (1 - (1 - b['tip']) * out ** 1.4)

    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    count = 22
    ys = [-half + 2 * half * (0.5 - 0.5 * math.cos(math.pi * k / count)) for k in range(count + 1)]
    cols = 4
    top_rows, bottom_rows, edges = [], [], []
    for y in ys:
        w = side(y)
        z = top(y)
        top_rows.append([bm.verts.new((-w + 2 * w * c / cols, y, z)) for c in range(cols + 1)])
        wb = max(w - b['under'], 0.02)
        bottom_rows.append([bm.verts.new((-wb + 2 * wb * c / cols, y * (half - b['under']) / half, z - thick)) for c in range(cols + 1)])
        edges.append([bm.verts.new((s * (w - 0.004), y, z - b['line'])) for s in (-1, 1)])
    faces = []
    for r in range(count):
        for c in range(cols):
            f = bm.faces.new((top_rows[r][c], top_rows[r][c + 1], top_rows[r + 1][c + 1], top_rows[r + 1][c]))
            f.material_index = 0
            faces.append(f)
            g = bm.faces.new((bottom_rows[r][c], bottom_rows[r + 1][c], bottom_rows[r + 1][c + 1], bottom_rows[r][c + 1]))
            g.material_index = 1
            faces.append(g)
        for s, (t_index, b_index) in enumerate(((0, 0), (cols, cols))):
            t0, t1 = top_rows[r][t_index], top_rows[r + 1][t_index]
            l0, l1 = edges[r][s], edges[r + 1][s]
            b0, b1 = bottom_rows[r][b_index], bottom_rows[r + 1][b_index]
            for quad, mat in (((t0, t1, l1, l0), 2), ((l0, l1, b1, b0), 3)):
                f = bm.faces.new(quad if s == 0 else tuple(reversed(quad)))
                f.material_index = mat
                faces.append(f)
    # Nose and tail caps: line strip and bevelled end.
    for r in (0, count):
        row_top, row_bottom, edge = top_rows[r], bottom_rows[r], edges[r]
        strip = [edge[0], *row_top, edge[1]]
        lower = [edge[0], *row_bottom, edge[1]]
        f = bm.faces.new(strip if r == count else list(reversed(strip)))
        f.material_index = 2
        f = bm.faces.new(lower if r == 0 else list(reversed(lower)))
        f.material_index = 3
    for face in bm.faces:
        if face.material_index == 0:
            for loop in face.loops:
                loop[uv].uv = (loop.vert.co.x / b['width'] + 0.5, 0.5 - loop.vert.co.y / b['length'])
        else:
            for loop in face.loops:
                loop[uv].uv = (0.5, 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mats, recalc=False), top


def jets_mesh(name, top, mats):
    """Four small round jets under the deck: a shallow dark cup whose glowing ring faces down, a dark dot in its middle."""
    b = BOARD
    bm = bmesh.new()
    segments = 14
    for x, y in b['jets']:
        z = top(y) - b['thick'] + 0.004
        r, depth = b['jet'], b['jetDepth']
        profile = [(z, r * 1.08), (z - depth, r), (z - depth, r * 0.62), (z - depth - 0.002, r * 0.6), (z - depth - 0.002, r * 0.32), (z - depth, r * 0.3), (z - depth, 0.0)]
        rings = []
        for height, radius in profile:
            if radius < 1e-6:
                rings.append([bm.verts.new((x, y, height))])
                continue
            rings.append([bm.verts.new((x + math.sin(k / segments * math.tau) * radius, y - math.cos(k / segments * math.tau) * radius, height)) for k in range(segments)])
        for index, (a, c) in enumerate(zip(rings, rings[1:])):
            mat = 1 if index in (2, 3, 4) else 0
            for k in range(segments):
                n = (k + 1) % segments
                face = bm.faces.new((a[k], c[0], a[n]) if len(c) == 1 else (a[k], c[k], c[n], a[n]))
                face.material_index = mat
    for face in bm.faces:
        if face.normal.z > 0.5:
            face.normal_flip()
    return finish(name, bm, mats, recalc=False)


def finish(name, bm, mats, recalc=True):
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for mat in mats:
        mesh.materials.append(mat)
    return mesh


def mesh_object(name, mesh, parent, location=(0, 0, 0), **extras):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    for key, value in extras.items():
        obj[key] = value
    return obj


def build(root):
    m = room.material
    shell = m('EasterEggShell', (1, 1, 1), 0.45)
    inside = m('EasterEggInside', (0.97, 0.95, 0.9), 0.8)
    deck = m('SilverDeck', (0.82, 0.84, 0.88), 0.28, 0.95)
    belly = m('SilverBelly', (0.36, 0.38, 0.42), 0.35, 0.9)
    neon = m('SilverNeon', (0.2, 0.85, 1.0), 0.3, emission=(0.2, 0.85, 1.0), strength=4.0)
    edge = m('SilverEdge', (0.66, 0.68, 0.72), 0.25, 0.95)
    cup = m('SilverJetCup', (0.08, 0.09, 0.11), 0.4, 0.8)
    jet = m('SilverJet', (0.16, 0.83, 1.0), 0.3, emission=(0.16, 0.83, 1.0), strength=6.0)

    x, z = SPOT
    room.anchor('EasterEgg_Spot', (x, -z, GROUND_Z), root, 0.0, egg=[EGG['height'], EGG['radius']], kicks=KICKS,
                cut=[CUT['middle'], CUT['size'], CUT['teeth']])
    library = room.anchor('EasterLibrary', (0, 0, 0), root)
    mesh_object('EasterEgg', egg_mesh('EasterEgg', [shell]), library, height=EGG['height'], radius=EGG['radius'])
    mesh_object('EasterShell_Bottom', shell_mesh('EasterShell_Bottom', False, [shell, inside]), library)
    mesh_object('EasterShell_Top', shell_mesh('EasterShell_Top', True, [shell, inside]), library)

    b = BOARD
    holder = room.anchor('SilverHoverboard', (0, 0, 0), library, 0.0, length=b['length'], width=b['width'])
    deck_mesh, top = board_mesh('SilverHoverboard_Deck', [deck, belly, neon, edge])
    mesh_object('SilverHoverboard_Deck', deck_mesh, holder)
    mesh_object('SilverHoverboard_Jets', jets_mesh('SilverHoverboard_Jets', top, [cup, jet]), holder)
    for i, (jx, jy) in enumerate(b['jets']):
        room.anchor(f'Hoverboard_Jet_{i}', (jx, jy, top(jy) - b['thick'] - b['jetDepth']), holder, 0.0, jet=i)
    for side_name, y in (('front', -b['feet']), ('back', b['feet'])):
        room.anchor(f'Hoverboard_Foot_{side_name}', (0, y, top(y)), holder, 0.0, foot=side_name)


def export_glb(root):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root, *root.children_recursive]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_extras=True, export_cameras=False, export_lights=False,
                              export_animations=False, **room.WEB_IMAGES)
    print(f'Easter GLB: {GLB} ({GLB.stat().st_size} bytes)')


def render(directory):
    """Review renders of the parts side by side (EEVEE, from the front and from below)."""
    directory.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items} else 'BLENDER_EEVEE'
    scene.render.resolution_x, scene.render.resolution_y = 1400, 800
    scene.render.film_transparent = False
    world = bpy.data.worlds.new('Review')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.08, 0.07, 0.11, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    scene.world = world
    library = bpy.data.objects['EasterLibrary']
    places = {'EasterEgg': (-1.6, 0, 0), 'EasterShell_Bottom': (-0.7, 0, 0), 'EasterShell_Top': (0.1, 0, 0.0), 'SilverHoverboard': (1.4, 0, 0.3)}
    for name, location in places.items():
        bpy.data.objects[name].location = location
    library.location = (0, 0, 0)
    sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    scene.collection.objects.link(sun)
    camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(camera)
    scene.camera = camera
    for label, location, target in (('front', (0, -4.2, 1.6), (0, 0, 0.35)), ('below', (1.4, -1.2, -1.0), (1.4, 0, 0.25)), ('above', (1.4, -1.4, 1.9), (1.4, 0, 0.3))):
        camera.location = location
        direction = Vector(target) - Vector(location)
        camera.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(directory / f'{label}.png')
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--replace-generated', action='store_true')
    parser.add_argument('--render', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    if (BLEND.exists() or GLB.exists()) and not args.replace_generated:
        raise RuntimeError('Easter outputs exist. Review them before using --replace-generated.')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    root = bpy.data.objects.new('Easter', None)
    bpy.context.collection.objects.link(root)
    root['stage'] = '20-easter'
    build(root)
    BLEND.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True)
    export_glb(root)
    if args.render:
        render(ROOT / 'assets' / 'renders' / 'easter')


if __name__ == '__main__':
    main()
