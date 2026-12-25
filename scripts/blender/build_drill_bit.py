"""Build a compact 8-1/2 in six-blade PDC bit with a stocky cutting crown."""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from common import *

clear_scene()
matrix=mat('Tungsten-carbide matrix',(.14,.052,.008),.58,.36)
steel=mat('Machined alloy connection steel',(.14,.18,.23),.78,.30)
carbide=mat('Tungsten-carbide cutter substrate',(.32,.34,.35),.66,.27)
diamond=mat('Dark PDC diamond table',(.012,.018,.022),.42,.2)
nozzle_mat=mat('Recessed hydraulic nozzle steel',(.035,.045,.05),.78,.25)
root=root_obj('PDC_Bit_Root')

# Short API regular pin (0.11 m) and stout shank (0.09 m).
cone('Pin_Taper',(0,0,.385),.055,.050,.11,steel,24)
for i in range(6):
    base_radius=.055-(i/5)*.005
    ring(f'Pin_Thread_Groove_{i+1}',(0,0,.343+i*.014),base_radius+.002,base_radius-.003,.004,steel,24)
cyl('Shank_Core',(0,0,.285),.055,.12,steel,vertices=24,bevel=.006)
ring('Shank_Neck_Collar',(0,0,.25),.062,.054,.04,steel,32)
for i in range(4):
    a=i*math.pi/2; slot=cube(f'Bit_Breaker_Flat_{i+1}',(.054*math.cos(a),.054*math.sin(a),.285),(.012,.036,.05),nozzle_mat,.002); slot.rotation_euler[2]=a

# Continuous contoured crown and central matrix body, 8.5 in gauge OD.
cone('Crown_Transition',(0,0,.075),.035,.085,.11,matrix,32)
cyl('Crown_Body',(0,0,.155),.085,.20,matrix,vertices=32,bevel=.008)
cyl('Bit_Body_Core',(0,0,.185),.070,.10,matrix,vertices=32,bevel=.006)

# Six solid swept blades spiral from the center cone to raised gauge pads.
for blade in range(6):
    base=2*math.pi*blade/6; verts=[]; faces=[]; rows=9
    for k in range(rows):
        t=k/(rows-1); r=.006+.094*t; ang=base+.34*t; half=.014/max(r,.040)
        zlo=.006+.18*t; zhi=.035+.19*t
        for theta,z in [(ang-half,zlo),(ang+half,zlo),(ang-half,zhi),(ang+half,zhi)]: verts.append((r*math.cos(theta),r*math.sin(theta),z))
    for k in range(rows-1):
        a=4*k; b=a+4
        faces.extend([(a,a+1,b+1,b),(a+2,b+2,b+3,a+3),(a,b,b+2,a+2),(a+1,a+3,b+3,b+1)])
    faces.extend([(0,2,3,1),(4*(rows-1),4*(rows-1)+1,4*(rows-1)+3,4*(rows-1)+2)])
    me=bpy.data.meshes.new(f'BladeMesh_{blade+1}'); me.from_pydata(verts,[],faces); me.materials.append(matrix)
    ob=bpy.data.objects.new(f'Blade_Solid_{blade+1}',me); bpy.context.collection.objects.link(ob); finish(ob,matrix,.003,False)
    ang=base+.34
    pad=cube(f'Gauge_Pad_{blade+1}',(.098*math.cos(ang),.098*math.sin(ang),.145),(.025,.028,.13),matrix,.005); pad.rotation_euler[2]=ang
    for row in range(7):
        t=.10+row*.13; r=.014+.084*t; a=base+.34*t+.06/max(r,.035)
        axis=(.62*math.cos(a),.62*math.sin(a),-.58)
        cutter_z=.025+.17*t
        cone_surface=.035+.050*max(0,min(1,(cutter_z-.02)/.11))
        surface_r=cone_surface+.006
        pos=Vector(((surface_r-.004)*math.cos(a),(surface_r-.004)*math.sin(a),cutter_z))
        orient_cylinder(f'Cutter_Substrate_{blade+1}_{row+1}',pos,.009,.016,carbide,axis,18)
        direction=Vector(axis).normalized(); facepos=pos+direction*.009
        orient_cylinder(f'Cutter_Diamond_Table_{blade+1}_{row+1}',facepos,.008,.005,diamond,axis,18)

# Recessed six-nozzle hydraulic pattern inside the junk slots near the crown center.
for i in range(6):
    a=2*math.pi*(i+.5)/6; r=.043; p=(r*math.cos(a),r*math.sin(a),.033)
    ring(f'Nozzle_Recess_{i+1}',p,.014,.007,.010,nozzle_mat,20)
    cyl(f'Bit_Nozzle_{i+1}',(p[0],p[1],.031),.006,.004,diamond,vertices=16,bevel=.001)
ring('Bit_Central_Cone_Pocket',(0,0,.027),.023,.014,.006,nozzle_mat,24)

group_parts('Bit_API_Pin',lambda n:n.startswith('Pin_') or n=='Pin_Taper',(0,0,.385))
group_parts('Bit_Shank',lambda n:n.startswith(('Shank_','Bit_Breaker_')) or n=='Shank_Neck_Collar',(0,0,.285))
group_parts('Bit_Body',lambda n:n.startswith(('Crown_','Bit_Body_Core')),(0,0,.145))
group_parts('Bit_Blades',lambda n:n.startswith('Blade_Solid_'),(0,0,.12))
group_parts('Bit_Cutters',lambda n:n.startswith(('Cutter_Substrate_','Cutter_Diamond_Table_')),(0,0,.14))
group_parts('Bit_Nozzles',lambda n:n.startswith(('Bit_Nozzle_','Nozzle_Recess_')) or n=='Bit_Central_Cone_Pocket',(0,0,.033))
group_parts('Bit_Gauge_Pads',lambda n:n.startswith('Gauge_Pad_'),(0,0,.145))
export_asset('drill_bit_pdc',root,.44,{'name':'8.5 in Six-Blade PDC Drill Bit (representative)','category':'drilling','interactiveParts':['Bit_API_Pin','Bit_Shank','Bit_Body','Bit_Blades','Bit_Cutters','Bit_Nozzles','Bit_Gauge_Pads'],'massKg':48,'bitDiameterIn':8.5,'nozzleCount':6,'cutterCount':42,'maxWobKips':35,'maxRpm':240,'maxTorqueFtLbs':12000,'maxTemperatureC':150,'materialGrade':'Tungsten Carbide Matrix / PDC','confidence':'representative; cutter layout and operating envelope vary by formation and OEM design'},second_preview=True,root_scale=.2159/.2206)
