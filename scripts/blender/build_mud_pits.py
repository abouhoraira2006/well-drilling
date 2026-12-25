"""Build the multi-compartment active mud tank with four modeled agitator pivots."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,flange_x

clear_scene(); m=oilfield_materials(); root=root_obj('Active_Mud_Pits_Root')
# 4.8 x 2.95 m skid and a closed rectangular tank with three internal baffles.
cube('MudPits_Skid_Floor',(0,0,.12),(4.8,2.95,.24),m['gunmetal'],.020)
housing=root_obj('MudPits_Outer_Housing')
cube('MudPits_Tank_Floor',(0,0,.28),(4.60,2.72,.10),m['steel'],.010)
for y in (-1.31,1.31): cube(f'MudPits_Tank_Long_Wall_{y}',(0,y,1.18),(4.60,.10,1.80),m['steel'],.012)
for x in (-2.25,2.25): cube(f'MudPits_Tank_End_Wall_{x}',(x,0,1.18),(.10,2.72,1.80),m['steel'],.012)
for x in (-.78,.78): cube(f'MudPits_Compartment_Baffle_{x}',(x,0,1.10),(.08,2.62,1.54),m['alloy'],.008)
# Corrugated tank stiffeners around the complete outside perimeter.
for side in (-1,1):
    for i in range(13):
        x=-2.12+i*.353
        cube(f'MudPits_Corrugation_{side}_{i+1:02d}',(x,side*1.37,1.18),(.045,.035,1.72),m['chrome'],.006)
for end in (-1,1):
    for i in range(7):
        y=-1.10+i*.366
        cube(f'MudPits_End_Rib_{end}_{i+1:02d}',(end*2.31,y,1.18),(.035,.045,1.72),m['chrome'],.006)
# Grated top walkways and safety-yellow perimeter handrails.
for x in (-1.90,-.95,0,.95,1.90):
    cube(f'MudPits_Catwalk_Grate_{str(x).replace("-","m")}',(x,0,2.13),(.82,2.80,.055),m['chrome'],.004)
    for i in range(10): cube(f'MudPits_Grate_Bar_{str(x).replace("-","m")}_{i}',(x-.37+i*.082,0,2.17),(.012,2.76,.012),m['gunmetal'],.001)
for y in (-1.48,1.48):
    for z in (2.30,2.62): cube(f'MudPits_Handrail_{y}_{z}',(0,y,z),(4.70,.045,.045),m['yellow'],.010)
    for x in (-2.20,-1.10,0,1.10,2.20): cube(f'MudPits_Rail_Post_{y}_{x}',(x,y,2.46),(.045,.045,.34),m['yellow'],.006)
# Access ladder on the near end, with evenly spaced steel rungs.
for y in (-.40,.40): polyline_tube(f'MudPits_Ladder_Rail_{y}',[(2.40,y,.25),(2.48,y,2.10)],.022,m['chrome'],1)
for i in range(9):
    z=.42+i*.19; cyl(f'MudPits_Ladder_Rung_{i+1}',(2.45,0,z),.018,.82,m['chrome'],'Y',12)
# Fluid-level meshes are a separate centered-pivot assembly for PVT fill changes.
fluid=root_obj('MudPits_Fluid_Level'); fluid.location=(0,0,.90)
for i,x in enumerate((-1.52,0,1.52),1):
    surface=cube(f'MudPits_Mud_Surface_{i}',(x,0,1.23),(1.42,2.48,1.90),m['mud'],.004)
    parent_preserve(surface,fluid)
# Four vertical gearboxes, shafts and impellers; each root origin is on its shaft axis.
agitators=root_obj('MudPits_Agitators')
for i,x in enumerate((-1.50,-.50,.50,1.50),1):
    pivot=root_obj(f'MudPits_Agitator_{i}'); pivot.location=(x,0,1.88)
    cyl(f'MudPits_Agitator_Shaft_{i}',(x,0,1.20),.050,1.36,m['chrome'],'Z',20)
    cube(f'MudPits_Agitator_Gearbox_{i}',(x,0,2.20),(.38,.38,.22),m['steel'],.025)
    cyl(f'MudPits_Agitator_Motor_{i}',(x,0,2.43),.18,.40,m['yellow'],'Z',24,.006)
    for tier,z in enumerate((.67,1.04),1):
        for blade in range(4):
            a=blade*math.pi/2
            fin=cube(f'MudPits_Agitator_Impeller_{i}_{tier}_{blade+1}',(x+.18*math.cos(a),.18*math.sin(a),z),(.36,.055,.022),m['chrome'],.004)
            fin.rotation_euler[2]=a
    for ob in list(bpy.context.scene.objects):
        exact={f'MudPits_Agitator_Shaft_{i}',f'MudPits_Agitator_Gearbox_{i}',f'MudPits_Agitator_Motor_{i}'}
        if ob.parent is None and (ob.name in exact or ob.name.startswith(f'MudPits_Agitator_Impeller_{i}_')): parent_preserve(ob,pivot)
    parent_preserve(pivot,agitators)
# Mud-gun spray manifold, transfer line and ultrasonic PVT sensor mast.
polyline_tube('MudPits_Transfer_Manifold',[(-2.0,-1.12,.52),(0,-1.12,.52),(2.0,-1.12,.52)],.045,m['red'],2)
for i,x in enumerate((-1.52,0,1.52),1):
    orient_cylinder(f'MudPits_Mud_Gun_{i}',(x,-1.08,.63),.035,.28,m['steel'],(0,.2,1),20)
    flange_x(f'MudPits_Transfer_Flange_{i}',x,-1.12,.52,.075,.040,.025,m['chrome'],m['steel'],8,.004)
cube('MudPits_PVT_Sensor_Mast',(2.12,-.95,2.42),(.055,.055,.44),m['chrome'],.008)
cyl('MudPits_PVT_Ultrasonic_Sensor',(2.12,-.95,2.68),.075,.12,m['yellow'],'Z',20,.004)
cube('MudPits_PVT_Readout',(2.20,-.95,2.22),(.20,.12,.16),m['steel'],.010)
for ob in list(bpy.context.scene.objects):
    if ob.parent is None and ob.name.startswith(('MudPits_Tank_','MudPits_Compartment_','MudPits_Corrugation_','MudPits_End_Rib_','MudPits_Catwalk_','MudPits_Grate_','MudPits_Handrail_','MudPits_Rail_Post_','MudPits_Ladder_')): parent_preserve(ob,housing)
required=['MudPits_Outer_Housing','MudPits_Fluid_Level','MudPits_Agitators','MudPits_Agitator_1','MudPits_Agitator_Shaft_1','MudPits_Agitator_Impeller_1_1_1','MudPits_Transfer_Manifold','MudPits_PVT_Ultrasonic_Sensor']
p={'equipmentId':'active-mud-pits','name':'Active Mud Pits & Agitators','category':'mud_system','interactiveParts':required,'nominalActiveVolumeM3':120,'agitatorCount':4,'agitatorPowerKwEach':15,'pvtGainAlarmM3':.5,'massKg':4200,'maxWorkingPressurePsi':0,'pressureRatingApplies':False,'maxTemperatureC':80,'materialGrade':'Nominal welded carbon-steel tank and stainless internals','specSource':'nominal_api_reference','specNote':'Catalog nominal active volume and four 15 kW agitators; atmospheric tank assembly'}
setup_anchors_and_export('active_mud_pits',root,p,required,.50,[(0,2.81,'active tank and agitator assembly')],variant_id='active-tank',ratio_objects=['MudPits_Outer_Housing'],max_triangles=22000)
