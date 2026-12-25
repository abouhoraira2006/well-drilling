"""Build a representative TDS-11SA top drive and pipe-handler assembly."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,flange_y

clear_scene(); m=oilfield_materials(); root=root_obj('TopDrive_TDS11SA_Root')
# Rear guide-dolly and torque-track carriage, 5.89 m reference working envelope.
housing=root_obj('TopDrive_Outer_Housing')
for x in (-1.45,1.45):
    cube(f'TopDrive_Guide_Rail_{x}',(x,.55,3.05),(.18,.22,5.70),m['steel'],.025)
    cube(f'TopDrive_Torque_Track_{x}',(x,.82,3.15),(.20,.18,5.45),m['gunmetal'],.020)
for z in (.45,1.35,2.35,3.65,4.65,5.75): cube(f'TopDrive_Carriage_Crossmember_{z}',(0,.55,z),(3.10,.22,.18),m['steel'],.020)
# Upper bail/swivel hook and full-radius forged lifting ring.
torus('TopDrive_Bail_Ring',(0,0,5.40),.50,.085,m['chrome'],'Y',32)
for side in (-1,1):
    polyline_tube(f'TopDrive_Bail_Leg_{side}',[(side*.42,0,4.35),(side*.42,0,4.90),(side*.28,0,5.20)],.075,m['chrome'],2)
    cyl(f'TopDrive_Bail_Pin_{side}',(side*.42,0,4.42),.11,.28,m['steel'],'Y',24,.004)
# High-pressure gooseneck from the standpipe side to the swivel inlet.
polyline_tube('TopDrive_Gooseneck',[(.82,0,3.55),(.82,0,4.10),(.70,0,4.40),(.48,0,4.48),(.30,0,4.38)],.075,m['steel'],2)
flange_y('TopDrive_Gooseneck_Union',.82,0,3.60,.135,.065,.060,m['chrome'],m['steel'],8,.008)
# Main forged gearbox and dual AC motors with cooling fins.
main=cube('TopDrive_Main_Housing',(0,0,3.02),(1.95,1.55,1.38),m['steel'],.065)
cube('TopDrive_Gearcase_Cover',(0,-.02,3.77),(1.60,1.34,.24),m['gunmetal'],.035)
for side in (-1,1):
    pivot=root_obj(f'TopDrive_AC_Motor_{"L" if side<0 else "R"}'); pivot.location=(side*.88,-.02,3.00)
    motor=cyl(f'TopDrive_AC_Motor_Housing_{side}',tuple(pivot.location),.38,1.30,m['yellow'],'Z',32,.008)
    cap=cyl(f'TopDrive_AC_Motor_Endcap_{side}',(side*.88,-.02,3.67),.32,.10,m['steel'],'Z',28,.004)
    for i in range(8):
        a=i*math.tau/8
        fin=cube(f'TopDrive_AC_Motor_Fin_{side}_{i+1}',(side*.88+.35*math.cos(a),-.02+.35*math.sin(a),3.02),(.035,.035,1.02),m['chrome'],.004)
        parent_preserve(fin,pivot)
    parent_preserve(motor,pivot); parent_preserve(cap,pivot)
# Cooling/intake cover on the carriage face.
for i in range(10): cube(f'TopDrive_Gearcase_Cooling_Fin_{i+1}',(-.72+i*.16,-.80,3.02),(.045,.08,.72),m['chrome'],.004)
# Main vertical quill is a rotating assembly with its Empty origin on the Z-axis center.
quill=root_obj('TopDrive_Quill'); quill.location=(0,0,1.72)
for name,z,r,d,material in [('TopDrive_Quill_Shaft',1.72,.145,1.38,m['chrome']),('TopDrive_Quill_Lower_Thread',1.05,.125,.36,m['alloy']),('TopDrive_Quill_Upper_Collar',2.30,.23,.22,m['steel'])]:
    part=cyl(name,(0,0,z),r,d,material,'Z',32,.004); parent_preserve(part,quill)
# IBOP safety valve and forged hydraulic torque clamp around the quill.
revolve_profile('TopDrive_IBOP_Body',[(.15,1.82),(.27,1.82),(.27,2.22),(.15,2.22)],m['steel'],32)
for z in (1.84,2.20): add_api_flange(f'TopDrive_IBOP_Flange_{z}',z,.30,.15,.055,m['chrome'],m['steel'],12,stud=.007)
cyl('TopDrive_Torque_Clamp_Body',(0,-.38,1.55),.19,.72,m['yellow'],'Z',28,.006)
for side in (-1,1):
    orient_cylinder(f'TopDrive_Torque_Clamp_Jaw_{side}',(side*.28,-.38,1.55),.075,.40,m['steel'],(1,0,0),20)
    orient_cylinder(f'TopDrive_Link_Tilt_Actuator_{side}',(side*.62,-.32,1.25),.070,.72,m['red'],(side*.40,0,.92),20)
# Twin elevator links have rotation pivots centered at the upper clevis pins.
for side in (-1,1):
    pivot=root_obj(f'TopDrive_Elevator_Link_{"L" if side<0 else "R"}'); pivot.location=(side*.52,0,1.25)
    link=polyline_tube(f'TopDrive_Elevator_Link_Bar_{side}',[(side*.52,0,1.25),(side*.52,0,.38),(side*.52,-.10,.22)],.065,m['chrome'],2)
    pin=cyl(f'TopDrive_Elevator_Link_Pin_{side}',(side*.52,0,1.25),.10,.26,m['steel'],'Y',24)
    parent_preserve(link,pivot); parent_preserve(pin,pivot)
# Lower elevator body and tong guide.
cube('TopDrive_Elevator',(0,0,.18),(1.55,.80,.24),m['yellow'],.035)
for side in (-1,1): cyl(f'TopDrive_Elevator_Clamp_{side}',(side*.53,-.02,.32),.10,.20,m['chrome'],'Z',20,.004)
for side in (-1,1):
    cube(f'TopDrive_Elevator_Lug_{side}',(side*.60,0,.31),(.18,.92,.16),m['steel'],.025)
for ob in list(bpy.context.scene.objects):
    if ob.parent is None and ob not in (root,housing) and ob.name.startswith('TopDrive_'): parent_preserve(ob,housing)
required=['TopDrive_Outer_Housing','TopDrive_Main_Housing','TopDrive_Bail_Ring','TopDrive_Gooseneck','TopDrive_Quill','TopDrive_IBOP_Body','TopDrive_Torque_Clamp_Body','TopDrive_Elevator_Link_L','TopDrive_Elevator_Link_R','TopDrive_Elevator','TopDrive_AC_Motor_Housing_-1','TopDrive_AC_Motor_Housing_1']
p={'equipmentId':'top-drive','name':'Top Drive TDS-11SA','category':'drilling_rig','interactiveParts':required,'horsepower':800,'maxRpm':228,'maxContinuousTorqueFtLbs':37500,'hoistingCapacityTon':500,'maxWorkingPressurePsi':5000,'massKg':12247,'maxTemperatureC':50,'materialGrade':'Nominal forged alloy steel and AC drive components; no equipment certification implied','specSource':'nominal_api_reference','specNote':'NOV TDS-11SA brochure/manual nominal base values; not a specific serial-number configuration'}
setup_anchors_and_export('top_drive_tds11sa',root,p,required,1.90,[(0,5.90,'top-drive and pipe-handler assembly')],variant_id='tds-115',ratio_objects=['TopDrive_Outer_Housing'])
