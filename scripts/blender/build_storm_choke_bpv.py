"""Build Storm Choke SSCSV and BPV wellhead plug as separate variants."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def spring(name,z0,z1,r,material,turns=6):
    curve=bpy.data.curves.new(name+'Path','CURVE'); curve.dimensions='3D'; curve.resolution_u=2; curve.bevel_depth=.0025; curve.bevel_resolution=2
    sp=curve.splines.new('POLY'); n=turns*16; sp.points.add(n)
    for i,p in enumerate(sp.points):
        t=i/n; a=t*turns*2*math.pi; p.co=(r*math.cos(a),r*math.sin(a),z0+(z1-z0)*t,1)
    o=bpy.data.objects.new(name,curve); bpy.context.collection.objects.link(o); curve.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.convert(target='MESH'); o=bpy.context.object; o.name=name; return o

def build_storm():
    clear_scene(); m=oilfield_materials(); root=root_obj('Storm_Choke_Root')
    add_threaded_sub('StormChoke_Lower_Connection',0,.075,.077,.031,m['alloy'],m['chrome'],8,.002,32,'box')
    # Full pressure shell encloses working parts for the runtime Cutaway toggle.
    revolve_profile('StormChoke_Outer_Housing',[(.031,.075),(.073,.075),(.073,.805),(.031,.805),(.031,.15)],m['steel'],32)
    add_threaded_sub('StormChoke_Upper_Connection',.805,.880,.077,.031,m['alloy'],m['chrome'],8,.002,32,'pin')
    fish=root_obj('StormChoke_Fishing_Neck'); fish.location=(0,0,.842)
    parent_preserve(bpy.data.objects['StormChoke_Upper_Connection'],fish)
    ring('StormChoke_Fishing_Neck_Lip',(0,0,.872),.066,.031,.016,m['chrome'],32)
    for i in range(6):
        a=2*math.pi*i/6; cube(f'StormChoke_Locking_Dog_{i+1}',(.070*math.cos(a),.070*math.sin(a),.740),(.017,.025,.038),m['carbide'],.002)
    # Three chevron V-packing rings, a pressure-balanced orifice/bean and spring poppet.
    for i,z in enumerate((.215,.247,.279),1):
        revolve_profile(f'StormChoke_V_Packing_{i}',[(.034,z-.012),(.062,z-.012),(.068,z),(.062,z+.012),(.034,z+.012)],m['rubber'],32)
    revolve_profile('StormChoke_Bean_Seat',[(.031,.405),(.021,.405),(.019,.420),(.019,.460),(.031,.460)],m['carbide'],32)
    cone('StormChoke_Spring_Poppet', (0,0,.424),.018,.010,.040,m['chrome'],24)
    spring('StormChoke_Differential_Spring',.475,.585,.038,m['chrome'],7)
    ring('StormChoke_Spring_Retainer',(0,0,.600),.052,.031,.012,m['steel'],24)
    req=['StormChoke_Outer_Housing','StormChoke_Fishing_Neck','StormChoke_Locking_Dog_1','StormChoke_Bean_Seat','StormChoke_Spring_Poppet','StormChoke_Differential_Spring','StormChoke_V_Packing_1','StormChoke_V_Packing_2','StormChoke_V_Packing_3','StormChoke_Lower_Connection','StormChoke_Upper_Connection']
    p={'equipmentId':'well-safety-barriers','name':'Storm Choke SSCSV','category':'completion_downhole','interactiveParts':req,'odIn':.146/.0254,'idIn':.062/.0254,'massKg':None,'maxDifferentialPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel, carbide bean, elastomer packing; OEM grade not asserted','ratingStatus':'Not asserted; source explicitly omits qualified pressure/material ratings'}
    setup_anchors_and_export('storm_choke_sscsv',root,p,req,6.03,['StormChoke_Lower_Connection','StormChoke_Outer_Housing','StormChoke_Upper_Connection'],variant_id='storm-choke-sscsv',ratio_objects=['StormChoke_Outer_Housing','StormChoke_Lower_Connection','StormChoke_Upper_Connection'])

def build_bpv():
    clear_scene(); m=oilfield_materials(); root=root_obj('BPV_Root')
    add_threaded_sub('BPV_Lower_Threaded_Connection',0,.070,.077,.031,m['alloy'],m['chrome'],8,.002,32,'box')
    revolve_profile('BPV_Outer_Housing',[(.031,.070),(.073,.070),(.073,.210),(.031,.210)],m['steel'],32)
    add_threaded_sub('BPV_Upper_Retrieval_Thread',.210,.280,.077,.031,m['alloy'],m['chrome'],8,.002,32,'pin')
    for i,z in enumerate((.050,.230),1):
        revolve_profile(f'BPV_Elastomer_Seal_{i}',[(.033,z-.004),(.069,z-.004),(.073,z),(.069,z+.004),(.033,z+.004)],m['rubber'],32)
    revolve_profile('BPV_Check_Dart_Poppet',[(.034,.125),(.043,.125),(.043,.155),(.034,.170)],m['chrome'],24)
    spring('BPV_Check_Spring',.165,.220,.043,m['chrome'],5)
    ring('BPV_Spring_Seat',(0,0,.222),.053,.031,.008,m['steel'],24)
    req=['BPV_Outer_Housing','BPV_Lower_Threaded_Connection','BPV_Upper_Retrieval_Thread','BPV_Elastomer_Seal_1','BPV_Elastomer_Seal_2','BPV_Check_Dart_Poppet','BPV_Check_Spring']
    p={'equipmentId':'well-safety-barriers','name':'BPV Wellhead Protection Plug','category':'completion_downhole','interactiveParts':req,'odIn':.146/.0254,'idIn':.062/.0254,'massKg':None,'maxDifferentialPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel and nitrile seals; OEM grade not asserted','ratingStatus':'Not asserted; source explicitly omits qualified pressure/material ratings'}
    setup_anchors_and_export('bpv_wellhead_plug',root,p,req,1.92,['BPV_Lower_Threaded_Connection','BPV_Outer_Housing','BPV_Upper_Retrieval_Thread'],variant_id='bpv-wellhead-plug',ratio_objects=['BPV_Outer_Housing','BPV_Lower_Threaded_Connection','BPV_Upper_Retrieval_Thread'])

build_storm(); build_bpv()
