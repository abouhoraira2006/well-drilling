"""Build a representative 1,600 HP triplex mud pump with 3 fluid ends."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import flange_x,flange_y,polyline_tube

clear_scene(); m=oilfield_materials(); root=root_obj('Triplex_Mud_Pump_Root')
# I-beam skid and crossmembers.
for x in (-1.55,1.55): cube(f'MudPump_Skid_Long_Rail_{x}',(x,0,.11),(.20,2.20,.22),m['gunmetal'],.018)
for y in (-.92,.92): cube(f'MudPump_Skid_Cross_Rail_{y}',(0,y,.11),(3.60,.18,.22),m['gunmetal'],.016)
for x in (-1.25,0,1.25): cube(f'MudPump_Skid_Crossmember_{x}',(x,0,.19),(.16,1.84,.16),m['steel'],.010)
# Cast/welded power end housing, side covers, top gear case and inspection bolts.
power=cube('MudPump_Power_End',(.65,0,.91),(1.75,1.75,1.30),m['steel'],.045)
for side in (-1,1):
    cyl(f'MudPump_Power_End_Inspection_Cover_{side}',(.65,side*.886,.93),.37,.025,m['chrome'],'Y',28,.004)
    cyl(f'MudPump_Power_End_Cover_Boss_{side}',(.65,side*.907,.93),.07,.028,m['gunmetal'],'Y',20)
cube('MudPump_Gear_Housing',(.63,0,1.68),(1.15,1.35,.25),m['gunmetal'],.025)
for x in (.10,1.17):
    for y in (-.67,.67): cyl(f'MudPump_Gear_Cap_{x}_{y}',(x,y,1.815),.07,.025,m['chrome'],'Z',20)
# Three forged fluid ends and bolted valve pots, 120-degree crank phase spacing.
fluid=root_obj('MudPump_Fluid_End')
for i,y in enumerate((-.54,0,.54),1):
    block=cube(f'MudPump_Fluid_End_Module_{i}',(-1.08,y,.66),(.86,.48,.72),m['red'],.035)
    cap=cyl(f'MudPump_Valve_Pot_Cover_{i}',(-1.08,y,1.075),.175,.14,m['chrome'],'Z',24,.004)
    flange=cyl(f'MudPump_Valve_Pot_Flange_{i}',(-1.08,y,1.005),.205,.045,m['steel'],'Z',24,.003)
    for j in range(8):
        a=j*math.tau/8
        cyl(f'MudPump_Valve_Pot_Stud_{i}_{j+1}',(-1.08+.177*math.cos(a),y+.177*math.sin(a),1.012),.008,.065,m['chrome'],'Z',6)
        cyl(f'MudPump_Valve_Pot_Nut_{i}_{j+1}',(-1.08+.177*math.cos(a),y+.177*math.sin(a),1.045),.012,.014,m['chrome'],'Z',6)
    parent_preserve(block,fluid); parent_preserve(cap,fluid); parent_preserve(flange,fluid)
# Suction manifold at low level and high-pressure discharge header above the fluid ends.
polyline_tube('MudPump_Suction_Manifold',[(-1.60,-.82,.38),(-.48,-.82,.38),(-.48,.82,.38),(-1.60,.82,.38)],.095,m['steel'],2)
flange_y('MudPump_Suction_Inlet_Flange',-1.60,-.82,.38,.145,.080,.045,m['chrome'],m['steel'],8,.007)
polyline_tube('MudPump_Discharge_Manifold',[(-1.56,-.88,1.42),(-.95,-.88,1.42),(-.95,.88,1.42),(-1.56,.88,1.42)],.075,m['red'],2)
for y in (-.54,0,.54):
    cyl(f'MudPump_Discharge_Riser_{str(y).replace("-","m")}',(-1.08,y,1.25),.055,.34,m['red'],'Z',20)
    flange_x(f'MudPump_Discharge_Flange_{str(y).replace("-","m")}',-1.08,y,1.42,.115,.055,.035,m['chrome'],m['steel'],8,.006)
# Dampener, neck flange, pressure gauge and relief line.
flange_y('MudPump_Dampener_Neck_Flange',-1.08,0,1.68,.145,.080,.045,m['chrome'],m['steel'],8,.007)
cyl('MudPump_Pulsation_Dampener_Neck',(-1.08,0,1.70),.12,.22,m['steel'],'Z',24,.004)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=.37,location=(-1.08,0,2.08)); damper=finish(bpy.context.object,m['yellow'],.004,True); damper.name='MudPump_Pulsation_Dampener'
cyl('MudPump_Dampener_Gauge_Stand',(-.84,-.22,2.28),.012,.22,m['chrome'],'Z',16)
cyl('MudPump_Dampener_Gauge',(-.84,-.22,2.41),.067,.035,m['chrome'],'Y',24)
polyline_tube('MudPump_Relief_Line',[(-1.08,0,2.43),(-.72,0,2.43),(-.72,0,1.74)],.020,m['red'],2)
# Drive motor, coupling and an animation-ready pulley pivot centered on its true axle.
bpy.ops.mesh.primitive_cylinder_add(vertices=28,radius=.34,depth=.95,location=(1.42,-.34,1.65)); motor=finish(bpy.context.object,m['steel'],.006,False); motor.name='MudPump_Drive_Motor'; motor.rotation_euler[1]=math.pi/2
for i in range(7): cyl(f'MudPump_Motor_Cooling_Fin_{i+1}',(1.42,-.34,1.20+i*.15),.37,.025,m['chrome'],'X',28)
pivot=root_obj('MudPump_Drive_Pulley'); pivot.location=(1.52,-.34,.92)
pulley=torus('MudPump_Drive_Pulley_Rim',tuple(pivot.location),.34,.045,m['yellow'],'Y',28); parent_preserve(pulley,pivot)
hub=cyl('MudPump_Drive_Pulley_Hub',tuple(pivot.location),.12,.18,m['chrome'],'Y',24,.005); parent_preserve(hub,pivot)
for y in (-.52,.52):
    cube(f'MudPump_Pulley_Guard_Rail_{y}',(1.50,y,.92),(.78,.045,.76),m['yellow'],.012)
    cube(f'MudPump_Pulley_Guard_Crossbar_{y}',(1.50,y,.92),(.045,.08,.76),m['steel'],.006)
required=['MudPump_Power_End','MudPump_Fluid_End','MudPump_Valve_Pot_Cover_1','MudPump_Suction_Manifold','MudPump_Discharge_Manifold','MudPump_Pulsation_Dampener','MudPump_Drive_Pulley','MudPump_Drive_Motor']
p={'equipmentId':'triplex-mud-pump','name':'Triplex Mud Pump (1,600 HP)','category':'mud_system','interactiveParts':required,'ratedInputHp':1600,'ratedSpeedSpm':120,'maxWorkingPressurePsi':5000,'testPressurePsi':10000,'massKg':24810,'maxFlowGpm':772,'strokeIn':12,'maxTemperatureC':121,'yieldStrengthPsi':75000,'materialGrade':'Nominal forged alloy-steel fluid end; no equipment certification implied','specSource':'nominal_api_reference','specNote':'Nominal 12-P-160 class values: 1,600 hp, 120 SPM, 5,000–7,500 psi liner-dependent performance, and 10,000 psi fluid-end hydrotest reference'}
setup_anchors_and_export('triplex_mud_pump',root,p,required,.75,[(0,2.45,'skid mounted pump assembly')],variant_id='triplex',ratio_objects=['MudPump_Power_End'])
