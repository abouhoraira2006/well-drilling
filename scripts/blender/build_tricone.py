"""Build the Three.js three-cone roller bit with animated cone pivots."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

clear_scene(); m=oilfield_materials(); root=root_obj('Tricone_Bit_Root')
# Threaded API pin, shoulder collar, and bronze-gold forged crown.
add_threaded_sub('Bit_API_Pin',.68,.90,.125,.055,m['chrome'],m['steel'],8,.018,32,'pin')
revolve_profile('Bit_Pin_Collar',[(.055,.62),(.150,.62),(.150,.68),(.055,.68)],m['chrome'],32)
revolve_profile('Bit_Crown',[(.055,.30),(.19,.30),(.20,.38),(.18,.62),(.055,.62)],m['matrix'],32)
ring('Bit_Crown_Shoulder',(0,0,.62),.15,.055,.035,m['matrix'],32)
for i in range(3):
    a=2*math.pi*i/3; rad=.155; x=rad*math.cos(a); y=rad*math.sin(a)
    # Integral leg / shirttail and outer tungsten gauge button band.
    leg=cube(f'Bit_Leg_{i+1}',(x,y,.39),(.09,.085,.42),m['matrix'],.022); leg.rotation_euler[2]=a
    for mod in leg.modifiers:
        if mod.type=='BEVEL': mod.segments=4
    pad=cube(f'Bit_Gauge_Pad_{i+1}',(x*1.40,y*1.40,.42),(.038,.09,.24),m['yellow'],.004); pad.rotation_euler[2]=a
    grease=cyl(f'Bit_Grease_Reservoir_{i+1}',(x*1.12,y*1.12,.55),.034,.026,m['chrome'],'Z',20,.002)
    ring(f'Bit_Grease_Cap_Rim_{i+1}',(x*1.12,y*1.12,.568),.030,.018,.009,m['gunmetal'],24)
    pivot=root_obj(f'Bit_Cone_{i+1}'); pivot.location=(x*.82,y*.82,.205)
    axis=Vector((-math.cos(a)*.72,-math.sin(a)*.72,-.69)).normalized()
    pivot.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    base=cone(f'Bit_Cone_Roller_{i+1}',tuple(pivot.location),.105,.020,.22,m['steel'],24); base.rotation_euler=pivot.rotation_euler; parent_preserve(base,pivot)
    for row,(zlocal,radius,count) in enumerate([(-.070,.083,12),(0,.061,10),(.070,.037,7)]):
        for t in range(count):
            ang=2*math.pi*t/count+i*.4
            local=Vector((math.cos(ang)*radius,math.sin(ang)*radius,zlocal))
            world=Vector(pivot.location)+pivot.rotation_euler.to_quaternion()@local
            bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=.012,radius2=.008,depth=.030,location=tuple(world))
            tooth=finish(bpy.context.object,m['carbide'],0,False); tooth.name=f'Bit_TCI_{i+1}_{row+1}_{t+1}'
            radial=pivot.rotation_euler.to_quaternion()@Vector((math.cos(ang),math.sin(ang),.18)).normalized()
            tooth.rotation_euler=radial.to_track_quat('Z','Y').to_euler(); parent_preserve(tooth,pivot)
    group_parts(f'Bit_Leg_Group_{i+1}',lambda n:n in {f'Bit_Leg_{i+1}',f'Bit_Gauge_Pad_{i+1}',f'Bit_Grease_Reservoir_{i+1}',f'Bit_Grease_Cap_Rim_{i+1}'},(x,y,.39))
# Three recessed steel jet ports occupy the inter-cone junk slots.
for i in range(3):
    a=2*math.pi*i/3+math.pi/3; x=.072*math.cos(a); y=.072*math.sin(a)
    ring(f'Bit_Nozzle_Recess_{i+1}',(x,y,.319),.026,.014,.010,m['gunmetal'],24)
    cyl(f'Bit_Nozzle_{i+1}',(x,y,.315),.012,.008,m['chrome'],'Z',20)
required=['Bit_API_Pin','Bit_Crown','Bit_Cone_1','Bit_Cone_2','Bit_Cone_3','Bit_Nozzle_1','Bit_Nozzle_2','Bit_Nozzle_3','Bit_Gauge_Pad_1','Bit_Gauge_Pad_2','Bit_Gauge_Pad_3']
group_parts('Bit_Body',lambda n:n.startswith(('Bit_Leg_','Bit_Gauge_','Bit_Grease_')),(0,0,.39))
group_parts('Bit_Nozzles',lambda n:n.startswith('Bit_Nozzle_'),(0,0,.315))
parent_model(root); root.scale=(.4157,.4157,.495)
physics={'equipmentId':'drill-bit','name':'Three-Cone Roller Drill Bit','category':'drilling','interactiveParts':required,'bitDiameterIn':8.5,'nozzleCount':3,'tciInsertCount':69,'massKg':None,'maxWobKips':None,'maxRpm':None,'maxTorqueFtLbs':None,'maxTemperatureC':None,'materialGrade':'Representative forged alloy steel and tungsten carbide; no OEM grade asserted','ratingStatus':'Not asserted; reference source supplies no qualified operating limits'}
setup_anchors_and_export('drill_bit_tricone',root,physics,required,1.80,['Bit_Crown','Bit_Pin_Collar','Bit_API_Pin'],variant_id='tricone',second_preview=True)
