"""Build a closed, representative API 6A tubing-head spool with landed hanger."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import annulus_x,flange_x

clear_scene(); m=oilfield_materials(); root=root_obj('Wellhead_Spool_Root')
# 1.28 m reference height, 0.36 m body, 0.46 m bolted flanges, 1.06 m outlet span.
add_api_flange('Spool_Bottom_API_Flange',.060,.230,.062,.120,m['steel'],m['chrome'],12,stud=.009)
revolve_profile('Spool_Outer_Housing',[(.062,0),(.180,0),(.180,1.280),(.145,1.280),(.145,.895),(.115,.760),(.062,.740),(.062,0)],m['steel'],32)
add_api_flange('Spool_Top_API_Flange',1.220,.230,.062,.120,m['steel'],m['chrome'],12,stud=.009)
# Tapered hanger bowl liner seated inside the pressure housing.
revolve_profile('Spool_Hanger_Bowl',[(.115,.760),(.145,.895),(.141,.895),(.111,.765)],m['chrome'],32)
# Hanger mandrel, upper BPV profile, and two seals seated against the bowl.
revolve_profile('Spool_Hanger_Mandrel',[(.038,.380),(.090,.380),(.095,.470),(.095,.690),(.128,.815),(.128,.875),(.082,.875),(.082,1.105),(.038,1.105)],m['alloy'],32)
add_elastomer_packoff('Spool_Hanger_Packoff',(.545,.655),.039,.119,.035,m['rubber'],m['chrome'])
add_threaded_sub('Spool_Hanger_BPV_Thread',1.015,1.180,.082,.038,m['alloy'],m['chrome'],8,.003,32,'pin')
# Radial lockdown screws and six-sided heads around the upper flange rim.
for i in range(12):
    a=2*math.pi*i/12; x,y=.197*math.cos(a),.197*math.sin(a)
    orient_cylinder(f'Spool_Lockdown_Screw_{i+1:02d}',(x,y,1.145),.009,.062,m['chrome'],(math.cos(a),math.sin(a),0),6)
    cyl(f'Spool_Lockdown_Hex_{i+1:02d}',(x*1.10,y*1.10,1.145),.014,.018,m['chrome'],'Z',6)

def outlet(side,label):
    y,z=0,.850; direction=1 if side>0 else -1
    def x(v): return direction*v
    # Flanged annulus neck, gate valve body and end flange, all continuous to spool wall.
    cyl(f'{label}_Outlet_Neck',(x(.225),y,z),.045,.100,m['steel'],'X',32)
    flange_x(f'{label}_Inlet_Flange',x(.285),y,z,.078,.036,.035,m['steel'],m['chrome'],8,.006)
    cyl(f'{label}_Gate_Body',(x(.385),y,z),.064,.180,m['steel'],'X',32,.006)
    flange_x(f'{label}_End_Flange',x(.495),y,z,.078,.036,.035,m['steel'],m['chrome'],8,.006)
    cyl(f'{label}_Bonnet',(x(.385),y,z+.090),.038,.095,m['steel'],'Z',24,.004)
    cyl(f'{label}_Stem',(x(.385),y,z+.148),.009,.035,m['chrome'],'Z',16)
    wheel=add_handwheel(f'{label}_Wheel',(x(.385),y,z+.183),.070,m['yellow'],'Z',.012)
    group=root_obj(label)
    for ob in list(bpy.context.scene.objects):
        if ob not in (root,group) and ob.parent is None and (ob.name.startswith(label+'_') or ob==wheel): parent_preserve(ob,group)

outlet(-1,'Spool_Outlet_Valve_L'); outlet(1,'Spool_Outlet_Valve_R')
# Side pressure-tap boss and capped gauge port.
orient_cylinder('Spool_Pressure_Gauge_Port',(.130,.130,.980),.018,.055,m['chrome'],(.707,.707,0),20)
orient_cylinder('Spool_Pressure_Gauge_Cap',(.151,.151,.980),.024,.014,m['steel'],(.707,.707,0),20)
# Group the hanger's internal working assembly for cutaway inspection.
hanger=root_obj('Spool_Tubing_Hanger')
for ob in list(bpy.context.scene.objects):
    if ob.parent is None and (ob.name.startswith(('Spool_Hanger_','Spool_Hanger_Packoff_'))): parent_preserve(ob,hanger)
required=['Spool_Outer_Housing','Spool_Bottom_API_Flange','Spool_Top_API_Flange','Spool_Lockdown_Screw_01','Spool_Outlet_Valve_L','Spool_Outlet_Valve_R','Spool_Outlet_Valve_L_Wheel','Spool_Outlet_Valve_R_Wheel','Spool_Tubing_Hanger','Spool_Hanger_Mandrel','Spool_Hanger_Packoff_Element_1','Spool_Hanger_BPV_Thread','Spool_Pressure_Gauge_Port']
physics={'equipmentId':'wellhead-spool','name':'Tubing-Head Spool & Hanger','category':'surface_wellhead','interactiveParts':required,'odIn':360/25.4,'idIn':62/25.4,'connectionOdIn':460/25.4,'referenceCasingIdIn':220/25.4,'massKg':None,'maxWorkingPressurePsi':None,'yieldStrengthPsi':None,'maxTensileLoadKips':None,'maxTemperatureC':None,'materialGrade':'Representative forged steel; no OEM grade asserted','ratingStatus':'Not asserted; source dimensions are representative and do not qualify pressure or material'}
setup_anchors_and_export('tubing_head_spool',root,physics,required,3.56,['Spool_Bottom_API_Flange','Spool_Outer_Housing','Spool_Top_API_Flange'],variant_id='single-hanger-two-outlets',ratio_objects=['Spool_Outer_Housing'])
