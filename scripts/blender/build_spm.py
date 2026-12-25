"""Build a representative oval side-pocket gas-lift mandrel."""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

clear_scene()
steel=mat('Forged SPM alloy steel',(.30,.34,.37),.8,.28)
dark=mat('Port window and main bore',(.025,.034,.04),.62,.34)
gold=mat('Gas-lift valve brass collar',(.56,.34,.075),.72,.25)
valve_steel=mat('Gas-lift valve machined steel',(.43,.46,.47),.78,.23)
root=root_obj('SPM_Root')

# 3-1/2 in tubing body with continuous production bore and threaded end subs.
ring('Main_Tubing',(0,0,.875),.0445,.038,1.55,steel,24)
ring('SPM_Bottom_Sub',(0,0,.105),.054,.038,.21,steel,24)
ring('SPM_Top_Sub',(0,0,1.645),.054,.038,.21,steel,24)
for i in range(7):
    ring(f'Bottom_Thread_{i+1}',(0,0,.025+i*.021),.055,.049,.004,steel,20)
    ring(f'Top_Thread_{i+1}',(0,0,1.585+i*.021),.055,.049,.004,steel,20)

# Offset oval side pocket section widens the assembly to 0.145 m overall.
cx=.045; cz=.875
chamber=cyl('Pocket_Chamber',(cx,0,cz),.028,.78,steel,vertices=24,bevel=.008); chamber.scale.y=.82; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
bore=cyl('Pocket_Bore_Shadow',(cx,0,cz),.018,.76,dark,vertices=20,bevel=.002); bore.scale.y=.82; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
lower_ramp=cone('Pocket_Lower_Transition_Ramp',(cx,0,.48),.018,.031,.16,steel,24); lower_ramp.scale.y=.82; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
upper_ramp=cone('Pocket_Upper_Transition_Ramp',(cx,0,1.27),.031,.018,.16,steel,24); upper_ramp.scale.y=.82; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
# Recessed front window exposes a retrievable, seated gas-lift valve in the pocket.
cube('Pocket_Port_Window',(cx,-.043,.875),(.036,.006,.42),dark,.006)
for z in [.65,1.10]: cube('Pocket_Window_Rim',(cx,-.047,z),(.050,.010,.025),steel,.004)
cyl('GLV_Valve_Body',(cx,-.021,.875),.018,.32,valve_steel,vertices=20,bevel=.003)
for z in [.73,.81,.94,1.02]: ring('GLV_Valve_Port_Band',(cx,-.021,z),.021,.014,.022,gold,16)
cyl('GLV_Nose',(cx,-.021,.70),.014,.035,gold,vertices=16,bevel=.002)
cyl('GLV_Latch',(cx,-.021,1.05),.014,.03,steel,vertices=16,bevel=.002)

# Orienting sleeve with mule-shoe lead-in ribs at the top sub.
ring('Orienting_Sleeve_Body',(0,0,1.51),.057,.039,.11,steel,24)
cone('Orienting_Mule_Shoe',(0,0,1.43),.045,.057,.07,steel,24)
for i in range(3):
    a=2*math.pi*i/3; cube(f'Orienting_Sleeve_Rib_{i+1}',(.053*math.cos(a),.053*math.sin(a),1.51),(.012,.018,.10),valve_steel,.003)

body=group_parts('SPM_Body',lambda n:n.startswith(('Main_Tubing','SPM_Bottom_Sub','SPM_Top_Sub','Bottom_Thread_','Top_Thread_')),(0,0,.875))
pocket=group_parts('SPM_Side_Pocket',lambda n:n.startswith(('Pocket_','GLV_')),(cx,0,cz))
valve=group_parts('SPM_GasLift_Valve',lambda n:n.startswith('GLV_'),(cx,-.021,.875))
# Keep gas-lift valve separately selectable while nested inside the pocket housing group.
parent_preserve(valve,pocket)
orient=group_parts('SPM_Orienting_Sleeve',lambda n:n.startswith('Orienting_'),(0,0,1.51))
parent_preserve(pocket,body); parent_preserve(orient,body)
pocket.scale.x=1.29

export_asset('spm',root,1.75,{'name':'Side Pocket Gas-Lift Mandrel (3-1/2 in tubing, representative)','category':'completion_downhole','interactiveParts':['SPM_Body','SPM_Side_Pocket','SPM_GasLift_Valve','SPM_Orienting_Sleeve'],'massKg':62,'odIn':5.5,'idIn':2.992,'maxWorkingPressurePsi':7500,'maxTemperatureC':160,'yieldStrengthPsi':80000,'maxTensileLoadKips':190,'valvePocketSizeIn':1.5,'confidence':'representative; mandrel profile and pressure envelope depend on tubing and valve specification'})
