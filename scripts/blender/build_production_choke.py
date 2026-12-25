"""Build a closed, full-scale adjustable angle-pattern production choke."""
import os
import sys
import math
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import flange_x

clear_scene()
m = oilfield_materials()
root = root_obj('Production_Choke_Root')
# Three.js uses millimetres with Y as the vertical axis. Convert Y=-280..382 mm
# into Blender Z=0..0.662 m while preserving the X outlet orientation.
def z_mm(y):
    return (y + 280.0) / 1000.0

# Bottom vertical connection: 165 mm flange and a 116 mm neck into the body.
inlet = revolve_profile('Choke_Inlet_Connection', [
    (.026, z_mm(-280)), (.0825, z_mm(-280)),
    (.0825, z_mm(-240)), (.058, z_mm(-240)),
    (.058, z_mm(-130)), (.026, z_mm(-130)),
], m['steel'], 32)
add_api_flange('Choke_Bottom_Inlet_Flange', .020, .0825, .026, .040,
               m['chrome'], m['steel'], 8, stud=.006)

# Forged pressure body with lower chamber, seat pocket, upper chamber and bonnet bore.
body_profile_mm = [
    (58, -130), (95, -110), (95, 110), (58, 130),
    (58, 190), (30, 190), (30, 95), (50, 90),
    (50, 18), (47, 18), (47, -10), (50, -10),
    (50, -95), (26, -100), (26, -130),
]
body = revolve_profile('Choke_Outer_Body',
                       [(r / 1000.0, z_mm(y)) for r, y in body_profile_mm],
                       m['steel'], 32)
# Bolted bonnet joint over the pressure-body shoulder.
bonnet_profile_mm = [
    (28, 190), (75, 190), (75, 214), (64, 214),
    (64, 295), (18, 295), (18, 232), (28, 232),
]
bonnet = revolve_profile('Choke_Bonnet',
                         [(r / 1000.0, z_mm(y)) for r, y in bonnet_profile_mm],
                         m['steel'], 32)
add_api_flange('Choke_Bonnet_API_Flange', z_mm(202), .075, .028, .024,
               m['chrome'], m['steel'], 8, stud=.005)

# The complete shell remains 360 degrees. Its named parent lets the viewer clip
# the housing dynamically while the seat, bean and translating needle stay distinct.
housing = root_obj('Choke_Outer_Housing')
for part in (inlet, body, bonnet, bpy.data.objects['Choke_Bottom_Inlet_Flange'],
             bpy.data.objects['Choke_Bonnet_API_Flange']):
    parent_preserve(part, housing)

# Machined replaceable seat and tapered adjustable needle inside the pressure body.
seat = revolve_profile('Choke_Bean_Seat', [
    (.018, z_mm(-10)), (.046, z_mm(-10)),
    (.046, z_mm(16)), (.018, z_mm(16)),
], m['chrome'], 32)
needle = root_obj('Choke_Needle_Stem')
needle.location = (0, 0, z_mm(96))  # centered translation pivot on the stem axis
needle_profile_mm = [
    (.001, -4), (.003, -1), (.011, 14), (.015, 30),
    (.015, 58), (.011, 84), (.012, 96), (.001, 96),
]
needle_mesh = revolve_profile('Choke_Needle_Tip',
                              [(r / 1000.0, z_mm(y)) for r, y in needle_profile_mm],
                              m['carbide'], 28)
rod = cyl('Choke_Needle_Rod', (0, 0, z_mm(232)), .012, .272,
          m['chrome'], 'Z', 24, .002)
parent_preserve(needle_mesh, needle)
parent_preserve(rod, needle)

# Stem packing rings and gland, matching the three-section packing stack.
for index, y in enumerate((236, 256, 276), 1):
    ring(f'Choke_Stem_Packing_{index}', (0, 0, z_mm(y + 9)), .018, .012,
         .018, m['rubber'], 28)
gland = revolve_profile('Choke_Stem_Gland', [
    (.014, z_mm(295)), (.044, z_mm(295)), (.044, z_mm(314)),
    (.036, z_mm(314)), (.036, z_mm(330)), (.014, z_mm(330)),
], m['chrome'], 28)
parent_preserve(gland, housing)

# Side outlet neck and bolted flange, centered at the reference outlet elevation.
outlet_z = z_mm(54)
cyl('Choke_Horizontal_Outlet_Neck', (.138, 0, outlet_z), .044, .104,
    m['steel'], 'X', 32, .003)
flange_x('Choke_Horizontal_Outlet_Flange', .210, 0, outlet_z,
         .0825, .026, .040, m['chrome'], m['steel'], 8, .006)
cyl('Choke_Outlet_Bore_Face', (.231, 0, outlet_z), .026, .004,
    m['gunmetal'], 'X', 28)

# Upstream and downstream pressure taps with machined hex plugs.
orient_cylinder('Choke_Upstream_Tap_Boss', (-.118, 0, z_mm(-55)), .020, .056,
                m['steel'], (1, 0, 0), 20)
orient_cylinder('Choke_Upstream_Tap_Plug', (-.158, 0, z_mm(-55)), .014, .026,
                m['chrome'], (1, 0, 0), 6)
cyl('Choke_Downstream_Tap_Boss', (.150, 0, z_mm(114)), .018, .040,
    m['steel'], 'Z', 20)
cyl('Choke_Downstream_Tap_Plug', (.150, 0, z_mm(144)), .013, .022,
    m['chrome'], 'Z', 6)

# Vertical-axis handwheel: horizontal wheel plane, fully above the bonnet.
# add_handwheel creates an Empty at the hub for clean Three.js rotation animation.
collar = cyl('Choke_Handwheel_Collar', (0, 0, z_mm(340)), .022, .020,
             m['steel'], 'Z', 24, .002)
hub = cyl('Choke_Handwheel_Hub', (0, 0, z_mm(360)), .024, .026,
          m['chrome'], 'Z', 24, .002)
wheel = root_obj('Choke_Handwheel')
wheel.location = (0, 0, z_mm(372))
rim = torus('Choke_Handwheel_Rim', tuple(wheel.location), .102, .012,
            m['yellow'], 'Z', 32)
parent_preserve(rim, wheel)
for spoke_index in range(4):
    angle = math.tau * spoke_index / 4
    direction = Vector((math.cos(angle), math.sin(angle), 0))
    center = Vector(wheel.location) + direction * .051
    spoke = orient_cylinder(f'Choke_Handwheel_Spoke_{spoke_index + 1}',
                            tuple(center), .0075, .096, m['yellow'],
                            tuple(direction), 12)
    parent_preserve(spoke, wheel)
wheel_hub = cyl('Choke_Handwheel_Hub_Core', tuple(wheel.location), .022,
                .020, m['chrome'], 'Z', 20, .002)
parent_preserve(wheel_hub, wheel)

# Parent remaining external and animated pieces to the model root without moving them.
for obj in list(bpy.context.scene.objects):
    if obj.parent is None and obj not in (root, housing) and obj.type in {'MESH', 'EMPTY'}:
        parent_preserve(obj, root)

required = [
    'Choke_Outer_Housing', 'Choke_Bottom_Inlet_Flange',
    'Choke_Horizontal_Outlet_Flange', 'Choke_Handwheel',
    'Choke_Needle_Stem', 'Choke_Bean_Seat', 'Choke_Needle_Tip',
    'Choke_Outlet_Bore_Face', 'Choke_Upstream_Tap_Plug',
    'Choke_Downstream_Tap_Plug', 'Choke_Stem_Gland',
]
physics = {
    'equipmentId': 'prod-choke-adjustable',
    'name': 'Adjustable Production Choke',
    'category': 'surface_production',
    'interactiveParts': required,
    'odIn': 190 / 25.4,
    'idIn': 52 / 25.4,
    'connectionOdIn': 165 / 25.4,
    'massKg': 320,
    'maxWorkingPressurePsi': 10000,
    'testPressurePsi': 15000,
    'yieldStrengthPsi': 75000,
    'maxTensileLoadKips': 80,
    'maxTemperatureC': 121,
    'chokeSize64thsMin': 4,
    'chokeSize64thsMax': 64,
    'materialGrade': 'Nominal forged alloy steel with tungsten-carbide trim',
    'specSource': 'nominal_api_reference',
    'specNote': 'Standard API/oilfield nominal reference values for simulation; not a vendor-specific certified rating.',
}
setup_anchors_and_export(
    'production_choke', root, physics, required, 3.47,
    ['Choke_Outer_Housing', 'Choke_Needle_Stem', 'Choke_Handwheel'],
    variant_id='adjustable-needle-angle', ratio_objects=['Choke_Outer_Housing'],
    preview_light_scale=.05,
)
