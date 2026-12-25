"""Build the catalog's base HWDP/drill-collar BHA family with representative sections."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,helix_points

clear_scene(); m=oilfield_materials(); root=root_obj('Drill_Collar_BHA_Root')
inside=.032; body=.1016; joint=.1143; length=3.000
# One continuous closed 360-degree thick-wall housing, with integral shoulder regions.
revolve_profile('DrillCollar_Outer_Housing',[
 (inside,.200),(joint,.200),(joint,.255),(body,.300),(body,.960),
 (body,.980),(body,1.740),(body,1.760),(body,1.920),
 (joint,1.940),(joint,2.260),(body,2.280),(body,2.745),
 (joint,2.780),(joint,3.000),(inside,3.000),(inside,.200)],m['alloy'],32)
# NC50 / 6-5/8 Reg-style illustrative box and pin thread forms; no connection certification implied.
add_threaded_sub('DrillCollar_Pin_Connection',0,.220,joint,inside,m['alloy'],m['chrome'],8,.002,32,'pin')
add_threaded_sub('DrillCollar_Box_Connection',2.780,3.000,joint,inside,m['alloy'],m['chrome'],8,.002,32,'box')
# Dark tungsten-carbide hardbanding wear bands at both tool joints.
for i,z in enumerate((.305,.385,2.605,2.685),1):
    ring(f'HWDP_Hardband_Wear_Ring_{i}',(0,0,z),joint*.995,body*.995,.035,m['gunmetal'],32)
# Forged integral HWDP center wear pad / upset.
ring('HWDP_Center_WearPad',(0,0,2.100),joint,body,.320,m['alloy'],32)
# Four shallow spiral mud grooves on the collar segment; the underlying shell remains closed.
grooves=root_obj('DrillCollar_Spiral_Grooves')
for i in range(4):
    a=i*math.pi/2
    groove=polyline_tube(f'DrillCollar_Spiral_Groove_{i+1}',helix_points(body-.001,.500,1.680,1.55,32,a),.0032,m['gunmetal'],1)
    parent_preserve(groove,grooves)
# Named smooth collar section marker preserves a separate inspection target without a cut shell.
slick=root_obj('DrillCollar_Slick_Body'); slick.location=(0,0,2.450)
# Elevator/slip recess shoulders and machined flats at the upper tool-joint region.
for i,z in enumerate((2.720,2.755),1):
    ring(f'DrillCollar_Elevator_Recess_{i}',(0,0,z),joint,body,.018,m['gunmetal'],32)
required=['DrillCollar_Outer_Housing','DrillCollar_Pin_Connection','DrillCollar_Box_Connection','DrillCollar_Spiral_Grooves','DrillCollar_Slick_Body','HWDP_Center_WearPad','HWDP_Hardband_Wear_Ring_1','DrillCollar_Elevator_Recess_1']
physics={'equipmentId':'drill-collar-bha','name':'HWDP & Drill Collars','category':'drilling_bha','interactiveParts':required,'odIn':8.0,'idIn':2.5,'toolJointOdIn':9.0,'connection':'NC50 / 6-5/8 in Reg representative geometry','massKg':None,'maxWorkingPressurePsi':None,'burstPressurePsi':None,'collapsePressurePsi':None,'yieldStrengthPsi':None,'maxTensileLoadKips':None,'maxTorqueFtLbs':None,'maxTemperatureC':None,'materialGrade':'Representative 4145H-modified alloy steel per catalog descriptor; not a material certification','ratingStatus':'Not asserted; catalog supplies only representative OD range and connection family'}
setup_anchors_and_export('drill_collar_bha',root,physics,required,12.0,['DrillCollar_Pin_Connection','DrillCollar_Outer_Housing','DrillCollar_Box_Connection'],variant_id=None,ratio_objects=['DrillCollar_Outer_Housing'])
