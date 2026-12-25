"""Build a representative cutaway tubing-retrievable flapper SCSSV/DHSV."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

clear_scene(); m=oilfield_materials(); root=root_obj('SCSSV_Root'); ri=.031
add_threaded_sub('SCSSV_Lower_EUE_Sub',0,.075,.077,.031,m['alloy'],m['chrome'],8,.002,32,'box')
# Full pressure shell encloses the working parts for the runtime Cutaway toggle.
revolve_profile('SCSSV_Outer_Housing',[(.039,.075),(.073,.075),(.073,.805),(.039,.805),(.039,.620),(.052,.588),(.052,.250),(.039,.218)],m['steel'],32)
revolve_profile('SCSSV_Flow_Tube',[(ri,.150),(.042,.150),(.042,.560),(.046,.570),(.046,.600),(ri,.600)],m['chrome'],32)
revolve_profile('SCSSV_Flapper_Seat',[(.029,.630),(.052,.630),(.052,.654),(.029,.654)],m['carbide'],32)
# The named Empty is the exact hinge pivot; the disc is an open-state flapper.
hinge=root_obj('SCSSV_Flapper'); hinge.location=(-.050,0,.646); hinge.rotation_euler[0]=math.radians(-78)
disc=cyl('SCSSV_Flapper_Disc',(-.011,0,.646),.039,.006,m['chrome'],'Z',30)
boss=cyl('SCSSV_Flapper_Seal_Boss',(-.011,0,.650),.024,.008,m['carbide'],'Z',24)
parent_preserve(disc,hinge); parent_preserve(boss,hinge)
cyl('SCSSV_Hinge_Pin',(-.050,0,.646),.0045,.060,m['carbide'],'Y',16)
# Six turn compression spring and spring seat, visible through the cutaway window.
curve=bpy.data.curves.new('SCSSV return spring path','CURVE'); curve.dimensions='3D'; curve.resolution_u=2; curve.bevel_depth=.0027; curve.bevel_resolution=2
spline=curve.splines.new('POLY'); samples=96; spline.points.add(samples)
for i,pt in enumerate(spline.points):
    t=i/samples; a=t*math.pi*12; pt.co=(.041*math.cos(a),.041*math.sin(a),.662+t*.118,1)
spring=bpy.data.objects.new('SCSSV_Closing_Spring',curve); bpy.context.collection.objects.link(spring); curve.materials.append(m['chrome'])
bpy.ops.object.select_all(action='DESELECT'); spring.select_set(True); bpy.context.view_layer.objects.active=spring; bpy.ops.object.convert(target='MESH'); spring=bpy.context.object; spring.name='SCSSV_Closing_Spring'
ring('SCSSV_Spring_Seat',(0,0,.784),.046,.031,.008,m['steel'],24)
# Stainless hydraulic control line port and 1/4-inch tube on the external side.
cyl('SCSSV_Control_Line_Boss',(.078,0,.760),.0105,.014,m['chrome'],'X',20,.001)
cyl('SCSSV_Control_Line_Hex',(.089,0,.760),.008,.010,m['chrome'],'X',6)
cyl('SCSSV_Control_Line',(.108,0,.760),.0032,.032,m['chrome'],'X',16)
cyl('SCSSV_Control_Line_Port',(.125,0,.760),.004,.004,m['gunmetal'],'X',12)
add_threaded_sub('SCSSV_Upper_EUE_Sub',.805,.880,.077,.031,m['alloy'],m['chrome'],8,.002,32,'pin')
required=['SCSSV_Outer_Housing','SCSSV_Flow_Tube','SCSSV_Flapper','SCSSV_Flapper_Seat','SCSSV_Hinge_Pin','SCSSV_Closing_Spring','SCSSV_Control_Line','SCSSV_Control_Line_Boss','SCSSV_Lower_EUE_Sub','SCSSV_Upper_EUE_Sub']
ratioObjects=['SCSSV_Outer_Housing','SCSSV_Lower_EUE_Sub','SCSSV_Upper_EUE_Sub']
parts={'equipmentId':'scssv-valve','name':'Tubing Retrievable SCSSV / DHSV','category':'completion_downhole','interactiveParts':required,'odIn':.146/.0254,'idIn':.062/.0254,'controlLineOdIn':.25,'massKg':None,'maxWorkingPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel, stainless control line and carbide seat; OEM grade not asserted','ratingStatus':'Not asserted; source explicitly omits qualified pressure/material ratings'}
setup_anchors_and_export('scssv_dhsv',root,parts,required,6.03,['SCSSV_Lower_EUE_Sub','SCSSV_Outer_Housing','SCSSV_Upper_EUE_Sub'],variant_id='tubing-retrievable-flapper',ratio_objects=ratioObjects)
