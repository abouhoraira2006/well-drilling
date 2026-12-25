"""Build the catalog's twin-motor linear-motion shale shaker."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,helix_points,flange_x

clear_scene(); m=oilfield_materials(); root=root_obj('Shale_Shaker_Root')
# Heavy underflow tank and welded support skid; tank walls are solid, with an open working top.
tank=root_obj('Shaker_Underflow_Tank')
cube('Shaker_Tank_Floor',(0,0,.38),(2.90,1.90,.16),m['steel'],.018)
for x in (-1.40,1.40): cube(f'Shaker_Tank_End_Wall_{x}',(x,0,.78),(.10,1.90,.72),m['steel'],.012)
for y in (-.90,.90): cube(f'Shaker_Tank_Side_Wall_{y}',(0,y,.78),(2.80,.10,.72),m['steel'],.012)
for x in (-1.35,1.35): cube(f'Shaker_Skid_Rail_{x}',(x,0,.13),(.18,1.95,.26),m['gunmetal'],.018)
for y in (-.84,.84): cube(f'Shaker_Skid_Crossmember_{y}',(0,y,.14),(2.8,.16,.28),m['gunmetal'],.014)
# Four large coil-spring isolators between tank frame and moving basket.
for i,(x,y) in enumerate(((-1.0,-.68),(1.0,-.68),(-1.0,.68),(1.0,.68)),1):
    pts=helix_points(.082,.94,1.31,5,12,i*.3); shifted=[(px+x,py+y,pz) for px,py,pz in pts]
    polyline_tube(f'Shaker_Isolation_Spring_{i}',shifted,.014,m['yellow'],2)
    cyl(f'Shaker_Spring_Seat_Lower_{i}',(x,y,.94),.11,.035,m['chrome'],'Z',20)
    cyl(f'Shaker_Spring_Seat_Upper_{i}',(x,y,1.31),.11,.035,m['chrome'],'Z',20)
# Basket pivot is at the mechanical center; its +X discharge end is slightly elevated.
basket=root_obj('Shaker_Basket'); basket.location=(0,0,1.38); basket.rotation_euler[1]=math.radians(-8)
frame=cube('Shaker_Basket_Frame',(0,0,0),(2.45,1.62,.30),m['steel'],.025); parent_preserve(frame,basket)
for side in (-1,1):
    rail=cube(f'Shaker_Basket_Side_Rail_{side}',(0,side*.79,.06),(2.42,.055,.22),m['chrome'],.008); parent_preserve(rail,basket)
# Four framed, fine metallic screen panels and crossbars.
screens=root_obj('Shaker_Screens')
for i in range(4):
    x=-.91+i*.61
    panel=cube(f'Shaker_Screen_Panel_{i+1}',(x,0,.17),(.56,1.43,.035),m['chrome'],.006); parent_preserve(panel,screens)
    for y in (-.73,.73):
        edge=cube(f'Shaker_Screen_Edge_{i+1}_{y}',(x,y,.20),(.58,.025,.045),m['steel'],.004); parent_preserve(edge,screens)
    # Fine parallel screen wires stay low-poly and readable at close inspection.
    for k in range(9):
        y=-.62+k*.155
        wire=cube(f'Shaker_Screen_Wire_{i+1}_{k+1}',(x,y,.192),(.52,.003,.003),m['chrome'],.001); parent_preserve(wire,screens)
parent_preserve(screens,basket)
# Rear possum-belly inlet box, weir lip, and inlet header.
cube('Shaker_Possum_Belly',(-1.10,0,1.04),(.65,1.70,1.15),m['steel'],.030)
cube('Shaker_Possum_Belly_Weir_Lip',(-.73,0,1.64),(.14,1.72,.07),m['chrome'],.008)
polyline_tube('Shaker_Mud_Inlet_Header',[(-1.10,-.70,1.66),(-1.10,.70,1.66)],.055,m['red'],2)
flange_x('Shaker_Mud_Inlet_Flange',-1.43,0,1.66,.092,.048,.038,m['chrome'],m['steel'],8,.005)
# Overhead crossbeam and twin orange eccentric vibrator motors.
cube('Shaker_Vibrator_Crossbeam',(0,0,1.88),(.30,1.76,.20),m['gunmetal'],.018)
motors=root_obj('Shaker_Vibrator_Motors')
for i,y in enumerate((-.48,.48),1):
    pivot=root_obj(f'Shaker_Vibrator_Motor_{i}'); pivot.location=(0,y,2.12)
    body=cyl(f'Shaker_Vibrator_Motor_Body_{i}',(0,y,2.12),.18,.62,m['yellow'],'X',28,.006)
    cap=cyl(f'Shaker_Vibrator_Motor_Endcap_{i}',(-.32,y,2.12),.19,.055,m['red'],'X',24,.004)
    for ob in (body,cap): parent_preserve(ob,pivot)
    parent_preserve(pivot,motors)
# Cuttings discharge lip and solids chute.
cube('Shaker_Cuttings_Discharge_Lip',(1.26,0,1.66),(.18,1.70,.12),m['chrome'],.010)
cube('Shaker_Cuttings_Chute',(1.45,0,1.39),(.24,1.45,.28),m['steel'],.018)
outer=root_obj('Shaker_Outer_Housing')
for ob in list(bpy.context.scene.objects):
    if ob not in (root,outer) and ob.parent is None: parent_preserve(ob,outer)
required=['Shaker_Underflow_Tank','Shaker_Basket','Shaker_Isolation_Spring_1','Shaker_Screens','Shaker_Screen_Panel_1','Shaker_Possum_Belly','Shaker_Vibrator_Motors','Shaker_Vibrator_Motor_1','Shaker_Cuttings_Discharge_Lip']
p={'equipmentId':'shale-shaker','name':'Linear Motion Shale Shaker','category':'mud_system','interactiveParts':required,'motion':'linear','screenApiMeshMin':140,'screenApiMeshMax':200,'linearGForceMin':6.5,'linearGForceMax':7.5,'maxCapacityLpm':3200,'motorCount':2,'massKg':5800,'maxWorkingPressurePsi':0,'pressureRatingApplies':False,'maxTemperatureC':80,'materialGrade':'Nominal welded structural steel and stainless screen cloth','specSource':'nominal_api_reference','specNote':'Nominal catalog screen range, G-force and capacity; atmospheric solids-control equipment'}
setup_anchors_and_export('shale_shaker',root,p,required,.80,[(0,2.40,'skid and suspended shaker assembly')],variant_id='linear',ratio_objects=['Shaker_Outer_Housing'])
