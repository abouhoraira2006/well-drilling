"""Build a complete 360-degree API-style drilling choke-manifold skid."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,flange_x,flange_y

clear_scene(); m=oilfield_materials(); root=root_obj('Choke_Manifold_Root')
# Welded 2.8 m skid, transverse rails, lifting padeyes and full-pressure pipe circuit.
for x in (-1.25,1.25): cube(f'Manifold_Skid_Long_Rail_{x}',(x,0,.11),(.18,1.75,.22),m['gunmetal'],.018)
for y in (-.78,.78): cube(f'Manifold_Skid_Cross_Rail_{y}',(0,y,.11),(2.8,.18,.22),m['gunmetal'],.018)
for i,(x,y) in enumerate(((-1.25,-.78),(-1.25,.78),(1.25,-.78),(1.25,.78)),1):
    torus(f'Manifold_Lifting_Padeye_{i}',(x,y,.31),.085,.018,m['chrome'],'Y',16)
    cube(f'Manifold_Padeye_Boss_{i}',(x,y,.23),(.18,.24,.12),m['steel'],.008)
# Central inlet buffer chamber, full 360-degree welded pressure body.
cyl('Manifold_Buffer_Chamber',(0,0,.86),.245,1.50,m['red'],'X',32,.006)
for x in (-.78,-.28,.28,.78):
    flange_x(f'Manifold_Buffer_Flange_{str(x).replace("-","m")}',x,0,.86,.285,.105,.055,m['steel'],m['chrome'],12,.008)
cyl('Manifold_Central_Inlet_Riser',(0,0,.49),.105,.58,m['red'],'Z',28,.004)
flange_y('Manifold_Central_Inlet_Flange',0,-.02,.25,.155,.070,.050,m['steel'],m['chrome'],8,.007)

# Parallel manual and hydraulic choke branches with bypass/bleed and flare header.
for side,label in ((-1,'Manual'),(1,'Hydraulic')):
    y=side*.43; z=.62
    pipe=polyline_tube(f'Manifold_{label}_Choke_Line',[(0,y,.86),(.24,y,.86),(.24,y,z),(1.02,y,z)],.070,m['red'],2)
    flange_x(f'Manifold_{label}_Inlet_Flange',.32,y,z,.135,.070,.055,m['steel'],m['chrome'],8,.007)
    flange_x(f'Manifold_{label}_Outlet_Flange',.96,y,z,.135,.070,.055,m['steel'],m['chrome'],8,.007)
    # Angled forged choke trim block and bonnet.
    direction=Vector((.45,0,.89)).normalized(); base=Vector((.62,y,z+.04))
    orient_cylinder(f'Manifold_Choke_{label}_Body',tuple(base),.115,.34,m['steel'],direction,28)
    orient_cylinder(f'Manifold_Choke_{label}_Bonnet',tuple(base+direction*.20),.082,.18,m['gunmetal'],direction,24)
    if label=='Hydraulic':
        actuator=orient_cylinder('Manifold_Choke_Hydraulic_Actuator',tuple(base+direction*.31),.070,.34,m['red'],direction,24)
        group=root_obj('Manifold_Choke_Hydraulic')
        for ob in list(bpy.context.scene.objects):
            if ob.parent is None and ob.name.startswith('Manifold_Choke_Hydraulic_'): parent_preserve(ob,group)
    else:
        orient_cylinder('Manifold_Choke_Manual_Stem',tuple(base+direction*.34),.014,.24,m['chrome'],direction,16)
        hand=add_handwheel('Manifold_Choke_Manual_Wheel',tuple(base+direction*.47),.092,m['yellow'],'Y',.014)
        group=root_obj('Manifold_Choke_Manual')
        for ob in list(bpy.context.scene.objects):
            if ob.parent is None and ob.name.startswith('Manifold_Choke_Manual_'): parent_preserve(ob,group)
    for gate_x in (.05,):
        gx=gate_x; gy=y; gz=z
        cyl(f'Manifold_{label}_Gate_Body_{gate_x}',(gx,gy,gz),.092,.18,m['steel'],'X',24,.004)
        flange_x(f'Manifold_{label}_Gate_Flange_{gate_x}',gx,gy,gz,.125,.066,.035,m['chrome'],m['steel'],8,.006)
        cyl(f'Manifold_{label}_Gate_Bonnet_{gate_x}',(gx,gy,gz+.12),.045,.16,m['steel'],'Z',20)
        add_handwheel(f'Manifold_Gate_{label}_{gate_x}_Wheel',(gx,gy,gz+.225),.061,m['yellow'],'Z',.010,20)
# Low-pressure bypass and upper bleed/flare header with bolted end flanges.
polyline_tube('Manifold_Bypass_Line',[(-1.02,0,.49),(-.62,0,.49),(-.62,.58,.49),(.60,.58,.49),(1.02,.58,.49)],.039,m['steel'],2)
polyline_tube('Manifold_Bleed_Flare_Header',[(-1.10,0,1.10),(-.86,0,1.36),(.86,0,1.36),(1.10,0,1.10)],.045,m['red'],2)
flange_x('Manifold_Bleed_Flare_End_Flange_L',-1.08,0,1.12,.092,.044,.035,m['chrome'],m['steel'],8,.005)
flange_x('Manifold_Bleed_Flare_End_Flange_R',1.08,0,1.12,.092,.044,.035,m['chrome'],m['steel'],8,.005)
# Gauge stand, diaphragm ring, dial face and needle.
cyl('Manifold_Gauge_Stand',(0,-.62,1.18),.018,1.12,m['chrome'],'Z',16)
cyl('Manifold_Gauge_Body',(0,-.62,1.80),.090,.055,m['steel'],'Y',28,.004)
cyl('Manifold_Gauge_Dial',(0,-.653,1.80),.071,.008,m['chrome'],'Y',28)
orient_cylinder('Manifold_Gauge_Needle',(0,-.660,1.80),.003,.050,m['gunmetal'],(.6,0,.8),8)
gauge=root_obj('Manifold_Pressure_Gauge')
for ob in list(bpy.context.scene.objects):
    if ob.parent is None and ob.name.startswith('Manifold_Gauge_'): parent_preserve(ob,gauge)
housing=root_obj('Manifold_Outer_Housing')
for ob in list(bpy.context.scene.objects):
    if ob.parent is None and (ob.name=='Manifold_Pressure_Gauge' or ob.name.startswith(('Manifold_Skid_','Manifold_Lifting_','Manifold_Padeye_','Manifold_Buffer_','Manifold_Central_','Manifold_Manual_','Manifold_Hydraulic_','Manifold_Bypass_','Manifold_Bleed_','Manifold_Choke_','Manifold_Gate_'))): parent_preserve(ob,housing)
required=['Manifold_Outer_Housing','Manifold_Buffer_Chamber','Manifold_Choke_Hydraulic','Manifold_Choke_Manual','Manifold_Choke_Hydraulic_Actuator','Manifold_Choke_Manual_Wheel','Manifold_Pressure_Gauge','Manifold_Gate_Manual_0.05_Wheel','Manifold_Gate_Hydraulic_0.05_Wheel','Manifold_Bypass_Line','Manifold_Bleed_Flare_Header']
p={'equipmentId':'choke-manifold','name':'Choke Manifold Skid','category':'well_control','interactiveParts':required,'maxWorkingPressurePsi':10000,'testPressurePsi':15000,'nominalLineIdIn':4.0,'massKg':6800,'yieldStrengthPsi':75000,'maxTensileLoadKips':300,'maxTemperatureC':121,'materialGrade':'Nominal forged/welded alloy steel; no product certification implied','specSource':'nominal_api_reference','specNote':'Nominal API 16C pressure class selected for simulator reference, not a vendor rating'}
setup_anchors_and_export('choke_manifold',root,p,required,.70,[(0,1.90,'complete welded manifold skid')],variant_id='remote-choke',ratio_objects=['Manifold_Outer_Housing'],max_triangles=22000)
