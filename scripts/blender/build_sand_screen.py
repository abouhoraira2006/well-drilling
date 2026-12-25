"""Build full-circumference slotted liner and wire-wrapped screen variants."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import polyline_tube,helix_points

def named_group(name,predicate):
    g=root_obj(name)
    for ob in list(bpy.context.scene.objects):
        if ob not in (g,) and ob.parent is None and predicate(ob.name): parent_preserve(ob,g)
    return g

def build_liner():
    clear_scene(); m=oilfield_materials(); root=root_obj('Slotted_Liner_Root')
    # 1.50 m reference joint, 140 mm OD body, continuous 360-degree pressure wall.
    add_threaded_sub('Liner_Lower_EUE_Sub',0,.080,.077,.059,m['alloy'],m['chrome'],6,.0015,24,'box')
    revolve_profile('Liner_Outer_Housing',[(.059,.080),(.070,.080),(.070,1.420),(.059,1.420)],m['steel'],32)
    add_threaded_sub('Liner_Upper_EUE_Sub',1.420,1.500,.077,.059,m['alloy'],m['chrome'],6,.0015,24,'pin')
    # Staggered dark inset slot marks wrap the complete circumference; shell stays closed.
    for row in range(8):
        z=.220+row*.150; count=16; phase=(row%2)*math.pi/count
        for col in range(count):
            a=2*math.pi*col/count+phase; r=.07025
            slot=cube(f'Liner_Flow_Slot_{row+1:02d}_{col+1:02d}',(r*math.cos(a),r*math.sin(a),z),(.034,.0016,.006),m['mud'],.0012)
            slot.rotation_euler[2]=a+math.pi/2
    slots=named_group('Liner_Flow_Slots',lambda n:n.startswith('Liner_Flow_Slot_'))
    # Three bow-spring centralizer rails follow the reference anatomy.
    for i in range(3):
        a=2*math.pi*i/3; pts=[]
        for j in range(25):
            t=j/24; r=.071+math.sin(math.pi*t)*.019; z=.160+.330*t
            pts.append((r*math.cos(a),r*math.sin(a),z))
        polyline_tube(f'Liner_Centralizer_Bow_{i+1}',pts,.004,m['chrome'],1)
    required=['Liner_Outer_Housing','Liner_Lower_EUE_Sub','Liner_Upper_EUE_Sub','Liner_Flow_Slots','Liner_Centralizer_Bow_1']
    p={'equipmentId':'slotted-liner','name':'Slotted Liner — Base Pipe','category':'completion_downhole','interactiveParts':required,'odIn':140/25.4,'idIn':118/25.4,'connectionOdIn':154/25.4,'massKg':None,'maxWorkingPressurePsi':None,'burstPressurePsi':None,'collapsePressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel; no OEM grade asserted','ratingStatus':'Not asserted; slot pattern and pressure/sand-control performance are illustrative'}
    setup_anchors_and_export('slotted_liner',root,p,required,10.71,['Liner_Lower_EUE_Sub','Liner_Outer_Housing','Liner_Upper_EUE_Sub'],variant_id='base-slotted-liner',ratio_objects=['Liner_Lower_EUE_Sub','Liner_Outer_Housing','Liner_Upper_EUE_Sub'])

def build_screen():
    clear_scene(); m=oilfield_materials(); root=root_obj('Wire_Wrapped_Screen_Root')
    add_threaded_sub('Screen_Lower_EUE_Sub',0,.080,.077,.044,m['alloy'],m['chrome'],6,.0015,24,'box')
    revolve_profile('Screen_Base_Pipe',[(.044,.080),(.055,.080),(.055,1.420),(.044,1.420)],m['steel'],32)
    add_threaded_sub('Screen_Upper_EUE_Sub',1.420,1.500,.077,.044,m['alloy'],m['chrome'],6,.0015,24,'pin')
    # Sparse perforations beneath the jacket and eight full-length support ribs.
    for row in range(5):
        z=.240+row*.235
        for col in range(16):
            a=2*math.pi*(col+(row%2)*.5)/16
            orient_cylinder(f'Screen_Base_Perforation_{row+1}_{col+1}',(.0545*math.cos(a),.0545*math.sin(a),z),.0032,.002,m['gunmetal'],(math.cos(a),math.sin(a),0),12)
    for i in range(8):
        a=2*math.pi*i/8
        cyl(f'Screen_Support_Rib_{i+1:02d}',(.060*math.cos(a),.060*math.sin(a),.750),.0038,1.180,m['chrome'],'Z',12)
    # Dense 42-turn continuous 360-degree keystone-wire jacket with end shrouds.
    polyline_tube('Screen_Helical_Wire_Wrap',helix_points(.071,.135,1.365,42,12),.00115,m['chrome'],1)
    ring('Screen_End_Shroud_Lower',(0,0,.125),.077,.055,.050,m['steel'],32)
    ring('Screen_End_Shroud_Upper',(0,0,1.375),.077,.055,.050,m['steel'],32)
    jacket=named_group('Screen_Outer_Housing',lambda n:n.startswith(('Screen_Support_Rib_','Screen_Helical_Wire_Wrap','Screen_End_Shroud_')))
    required=['Screen_Outer_Housing','Screen_Base_Pipe','Screen_Helical_Wire_Wrap','Screen_Support_Rib_01','Screen_End_Shroud_Lower','Screen_Lower_EUE_Sub','Screen_Upper_EUE_Sub']
    p={'equipmentId':'slotted-liner','name':'Wire-Wrapped Sand Screen','category':'completion_downhole','interactiveParts':required,'variant':'wire_wrapped_screen','odIn':142/25.4,'idIn':88/25.4,'connectionOdIn':154/25.4,'supportRibCount':8,'wireWrapTurns':42,'massKg':None,'maxWorkingPressurePsi':None,'burstPressurePsi':None,'collapsePressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel and stainless wire; no OEM grade asserted','ratingStatus':'Not asserted; wire-wrap and filtration performance are illustrative'}
    setup_anchors_and_export('wire_wrapped_sand_screen',root,p,required,10.56,['Screen_Lower_EUE_Sub','Screen_Base_Pipe','Screen_Upper_EUE_Sub'],variant_id='wire-wrapped-screen',ratio_objects=['Screen_Lower_EUE_Sub','Screen_Base_Pipe','Screen_Upper_EUE_Sub'])

build_liner(); build_screen()
