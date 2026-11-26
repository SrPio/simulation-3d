"""Pull the tragus of both ears towards the head in the animated V4 (developer-v4-interactions.blend).

The tragus (the small flap in front of the ear canal) stood about 1 cm further out than the rest of
the ear and read as a ball stuck to the side of the head in the game view. The vertices round it are
moved inwards along X with a smooth falloff, so nothing else of the head, rig or clips changes.

Run after retarget_ual_v4.py, then export_assets.py --variant v4-interactions --replace-generated.
The mesh keeps a `tucked_ears` property, so running it twice does nothing the second time.

  blender --background --factory-startup --python-exit-code 1 --python scripts/blender/tuck_ears_v4.py
      -- [--replace-generated] [--render DIR]
"""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TARGET = ROOT / 'assets' / 'blender' / 'developer-v4-interactions.blend'

# Blender coordinates (facing -Y, Z up), measured on the web head: the tragus peaks at |x| 0.300,
# y -0.046, z 2.182 while the ear's rim round it stays near 0.29.
TRAGUS = {'y': -0.046, 'z': 2.182, 'ry': 0.020, 'rz': 0.026, 'depth': 0.013, 'from_x': 0.262, 'ramp': 0.028}


def tuck(obj):
    if obj.data.get('tucked_ears'):
        print('Ears already tucked')
        return 0
    inv = obj.matrix_world.inverted()
    moved = 0
    for v in obj.data.vertices:
        p = obj.matrix_world @ v.co
        ax = abs(p.x)
        if ax <= TRAGUS['from_x']:
            continue
        r2 = ((p.y - TRAGUS['y']) / TRAGUS['ry']) ** 2 + ((p.z - TRAGUS['z']) / TRAGUS['rz']) ** 2
        if r2 > 9:
            continue
        # Bell round the tragus, faded in from the side of the head so the cheek never moves.
        side = min(1.0, (ax - TRAGUS['from_x']) / TRAGUS['ramp'])
        side = side * side * (3 - 2 * side)
        dx = TRAGUS['depth'] * math.exp(-r2) * side
        if dx < 1e-5:
            continue
        p.x -= math.copysign(dx, p.x)
        v.co = inv @ p
        moved += 1
    obj.data['tucked_ears'] = True
    obj.data.update()
    return moved


def render(directory):
    directory.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    for arm in bpy.data.objects:
        if arm.type == 'ARMATURE':
            arm.data.pose_position = 'REST'
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = scene.render.resolution_y = 700
    scene.render.film_transparent = False
    world = scene.world or bpy.data.worlds.new('World')
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.08, 0.06, 0.12, 1)
    for name, rot, energy in (('Key', (50, 0, -35), 4.0), ('Fill', (60, 0, 140), 1.5)):
        light = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN'))
        light.data.energy = energy
        light.rotation_euler = [math.radians(a) for a in rot]
        scene.collection.objects.link(light)
    cam = bpy.data.objects.new('TuckCam', bpy.data.cameras.new('TuckCam'))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 0.75
    scene.collection.objects.link(cam)
    scene.camera = cam
    target = Vector((0, -0.04, 2.15))
    for name, yaw, pitch in (('front', 0, 0), ('three-quarter', 40, 12), ('high', 45, 35)):
        d = Vector((math.sin(math.radians(yaw)) * math.cos(math.radians(pitch)),
                    -math.cos(math.radians(yaw)) * math.cos(math.radians(pitch)), math.sin(math.radians(pitch))))
        cam.location = target + d * 3
        cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = str(directory / f'{name}.png')
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--replace-generated', action='store_true')
    parser.add_argument('--render', type=Path)
    parser.add_argument('--before', action='store_true', help='render without tucking')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    bpy.ops.wm.open_mainfile(filepath=str(TARGET))
    head = bpy.data.objects.get('Head')
    if head is None:
        raise RuntimeError('Missing Head mesh')
    if not args.before:
        print(f'Moved {tuck(head)} vertices')
    if args.replace_generated and not args.before:
        bpy.ops.wm.save_as_mainfile(filepath=str(TARGET))
    if args.render:
        render(args.render)


if __name__ == '__main__':
    main()
