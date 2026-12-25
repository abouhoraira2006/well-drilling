"""Build a tall, representative vertical production tree matching the app layout."""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
from common import *

clear_scene()
steel=mat('Forged gunmetal steel',(.15,.19,.26),.74,.42)
machined=mat('Brushed machined steel',(.34,.41,.50),.82,.38)
dark=mat('Through-bore gunmetal',(.018,.025,.034),.48,.48)
yellow=mat('Safety yellow handwheels',(.78,.39,.006),.38,.32)
red=mat('Hydraulic SSV safety red',(.62,.025,.018),.42,.34)
face=mat('Gauge ivory dial',(.88,.90,.89),.08,.5)
ink=mat('Gauge markings',(.012,.016,.022),.15,.42)
root=root_obj('Xmas_Tree_Root')

def hardware(prefix,center,radius,count,axis='Z',span=.115):
    """Visible stud and hex-nut circle around a flange face."""
    x,y,z=center; verts=[]; faces=[]
    def prism(point,rad,depth,sides=6):
        base=len(verts)
        for end in [-.5,.5]:
            for k in range(sides):
                a=2*math.pi*k/sides
                if axis=='Z': verts.append((point[0]+rad*math.cos(a),point[1]+rad*math.sin(a),point[2]+end*depth))
                else: verts.append((point[0]+end*depth,point[1]+rad*math.cos(a),point[2]+rad*math.sin(a)))
        faces.extend([tuple(base+k for k in range(sides-1,-1,-1)),tuple(base+sides+k for k in range(sides))])
        for k in range(sides): faces.append((base+k,base+(k+1)%sides,base+sides+(k+1)%sides,base+sides+k))
    for i in range(count):
        a=2*math.pi*i/count+math.pi/count
        if axis=='Z': point=(x+radius*math.cos(a),y+radius*math.sin(a),z)
        else: point=(x,y+radius*math.cos(a),z+radius*math.sin(a))
        offset=span*.5-.006
        nutpoint=(point[0],point[1],point[2]+offset) if axis=='Z' else (point[0]+offset,point[1],point[2])
        prism(nutpoint,.014,.012)
    mesh=bpy.data.meshes.new(prefix+'Mesh'); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(prefix,mesh); bpy.context.collection.objects.link(obj); finish(obj,machined,0,False)

def vertical_flange(prefix,z,outer=.17,inner=.039,thickness=.07,count=12):
    ring(prefix,(0,0,z),outer,inner,thickness,machined,24,.001)
    hardware(prefix+'_Fastener',(0,0,z),outer*.79,count,'Z',thickness+.035)

def x_flange(prefix,x,z,outer=.112,bore=.039,thickness=.026,count=6):
    cyl(prefix,(x,0,z),outer,thickness,machined,'X',24,.002)
    cyl(prefix+'_Bore',(x,0,z),bore,thickness+.003,dark,'X',24,.001)
    hardware(prefix+'_Fastener',(x,0,z),outer*.79,count,'X',thickness+.025)

def gauge(prefix,center,r=.036,axis='Y'):
    x,y,z=center
    cyl(prefix+'_Case',center,r,.035,machined,axis,16,.003)
    offset=.020 if axis=='Y' else .020
    facecenter=(x,y-offset,z) if axis=='Y' else (x,y,z+offset)
    cyl(prefix+'_Dial',facecenter,r*.76,.008,face,axis,16,.001)
    torus(prefix+'_Bezel',((x,y-offset-.005,z) if axis=='Y' else (x,y,z+offset+.005)),r*.80,.005,machined,axis)
    for i in range(7):
        a=math.pi*.18+math.pi*.64*i/6
        tick=(x+r*.55*math.cos(a),y-offset-.010,z+r*.55*math.sin(a)) if axis=='Y' else (x+r*.55*math.cos(a),y+r*.55*math.sin(a),z+offset+.010)
        cyl(f'{prefix}_Tick_{i+1}',tick,.0025,.003,ink,axis,8,0)
    needle=cube(prefix+'_Needle',(x,y-offset-.013,z+.004) if axis=='Y' else (x,y,z+offset+.013),(.003,.003,r*.48),ink,.001)
    if axis=='Y': needle.rotation_euler[1]=-.42
    else: needle.rotation_euler[2]=-.42

# 1) Tubing-head adapter flange, with flush face and through bore.
ring('Adapter_Flange',(0,0,.035),.170,.039,.070,machined,24,.001)
hardware('Adapter_Fastener',(0,0,.035),.137,12,'Z',.105)
ring('Adapter_Upper_Landing',(0,0,.072),.145,.039,.018,steel,16)
group_parts('Tree_Adapter_Flange',lambda n:n.startswith('Adapter_'),(0,0,.035))

# 2) Lower manual master valve (LMV), forged vertical body and left-facing wheel.
ring('LMV_Lower_Spool_Face',(0,0,.085),.150,.039,.030,machined,24)
ring('LMV_Body',(0,0,.215),.120,.039,.230,steel,24)
ring('LMV_Upper_Spool_Face',(0,0,.345),.150,.039,.030,machined,24)
hardware('LMV_Lower_Fastener',(0,0,.085),.119,6,'Z',.055)
hardware('LMV_Upper_Fastener',(0,0,.345),.119,6,'Z',.055)
ring('LMV_Bonnet',(0,-.122,.215),.072,.025,.086,steel,24)
cyl('LMV_Cover',(-.218,0,.215),.088,.024,machined,'X',16,.002)
hardware('LMV_Cover_Fastener',(-.218,0,.215),.074,8,'X',.044)
cyl('LMV_Stem',(-.278,0,.215),.016,.104,machined,'X',16,.002)
group_parts('Tree_Master_Lower',lambda n:n.startswith('LMV_'),(0,0,.215))
lmv_wheel=four_spoke_wheel('Tree_Master_Lower_Wheel',(-.345,0,.215),.128,yellow,'X',.013)

# 3) Compact full-bore spool and upper master valve with red SSV actuator.
ring('Inter_Master_Spool',(0,0,.380),.095,.039,.040,steel,16)
ring('UMV_Lower_Face',(0,0,.415),.150,.039,.030,machined,24)
ring('UMV_Body',(0,0,.545),.120,.039,.230,steel,24)
ring('UMV_Upper_Face',(0,0,.675),.150,.039,.030,machined,24)
hardware('UMV_Lower_Fastener',(0,0,.415),.119,6,'Z',.055)
hardware('UMV_Upper_Fastener',(0,0,.675),.119,6,'Z',.055)
cyl('UMV_Actuator_Bonnet',(-.170,0,.545),.074,.100,steel,'X',16,.004)
actuator_pivot=(-.320,0,.545)
cyl('UMV_Actuator_Red_Cylinder',actuator_pivot,.098,.200,red,'X',24,.004)
cyl('UMV_Actuator_End_Flange',(-.432,0,.545),.106,.024,machined,'X',24,.002)
cyl('UMV_Actuator_End_Cap',(-.454,0,.545),.058,.020,steel,'X',16,.002)
cyl('UMV_Actuator_Piston_Rod',(-.510,0,.545),.014,.092,machined,'X',16,.002)
for side in [-1,1]:
    cyl(f'UMV_Actuator_Tie_Rod_{side}',(-.325,side*.052,.545),.006,.220,machined,'X',10,.001)
    cyl(f'UMV_Actuator_Hydraulic_Port_{side}',(-.300,side*.068,.620),.012,.030,machined,'Z',12,.002)
group_parts('Tree_Master_Upper',lambda n:n.startswith('UMV_') and not n.startswith('UMV_Actuator_'),(0,0,.545))
group_parts('Tree_Master_Upper_Actuator',lambda n:n.startswith('UMV_Actuator_'),actuator_pivot)

# 4) Heavy four-way flow cross and front pressure tap.
ring('Cross_Lower_Neck',(0,0,.715),.095,.039,.040,steel,16)
ring('Cross_Bottom_Flange',(0,0,.742),.170,.039,.070,machined,24)
ring('Cross_Tee_Block',(0,0,.950),.135,.039,.416,steel,24)
ring('Cross_Top_Flange',(0,0,1.158),.170,.039,.070,machined,24)
hardware('Cross_Bottom_Fastener',(0,0,.742),.137,6,'Z',.105)
hardware('Cross_Top_Fastener',(0,0,1.158),.137,6,'Z',.105)
for side,label in [(-1,'Kill'),(1,'Prod')]:
    cyl(f'Cross_{label}_Neck',(side*.205,0,.950),.072,.140,steel,'X',16,.003)
    x_flange(f'Cross_{label}_Flange',side*.270,.950,.112,.039,.050,8)
group_parts('Tree_Flow_Cross',lambda n:n.startswith(('Cross_','Tree_Flow_Cross')),(0,0,.950))
cyl('Cross_Pressure_Port_Boss',(0,-.152,.965),.048,.060,machined,'Y',16,.003)
cyl('Cross_Pressure_Port_Dial',(0,-.186,.965),.033,.008,dark,'Y',16,.001)
torus('Cross_Pressure_Port_Rim',(0,-.192,.965),.038,.005,machined,'Y')
group_parts('Tree_Cross_Pressure_Port',lambda n:n.startswith('Cross_Pressure_Port_'),(0,-.192,.965))

# 5) Left kill wing with top-mounted yellow wheel and bolted blind end.
cyl('Kill_Wing_Neck',(-.350,0,.950),.073,.160,steel,'X',16,.003)
cyl('Kill_Wing_Valve_Body',(-.385,0,.950),.098,.190,steel,'X',24,.004)
x_flange('Kill_Wing_Outer_Flange',-.490,.950,.112,.039,.050,8)
x_flange('Kill_Wing_Blind_Cap',-.540,.950,.112,.039,.032,8)
cyl('Kill_Wing_Bonnet',(-.385,0,1.055),.052,.070,steel,'Z',16,.003)
cyl('Kill_Wing_Stem',(-.385,0,1.120),.012,.070,machined,'Z',14,.002)
kill=group_parts('Tree_Wing_Kill',lambda n:n.startswith('Kill_Wing_'),(-.385,0,.950))
kill_wheel=four_spoke_wheel('Tree_Wing_Kill_Wheel',(-.385,0,1.165),.092,yellow,'Z',.011)
parent_preserve(kill_wheel,kill)

# 6) Right production wing, top valve wheel, adjustable choke, and swept elbow.
cyl('Prod_Wing_Neck',(.350,0,.950),.073,.160,steel,'X',16,.003)
cyl('Prod_Wing_Valve_Body',(.385,0,.950),.098,.190,steel,'X',24,.004)
x_flange('Prod_Wing_Outer_Flange',.490,.950,.112,.039,.050,8)
cyl('Prod_Wing_Bonnet',(.385,0,1.055),.052,.070,steel,'Z',16,.003)
cyl('Prod_Wing_Stem',(.385,0,1.120),.012,.070,machined,'Z',14,.002)
prod=group_parts('Tree_Wing_Prod',lambda n:n.startswith('Prod_Wing_'),(.385,0,.950))
prod_wheel=four_spoke_wheel('Tree_Wing_Prod_Wheel',(.385,0,1.165),.092,yellow,'Z',.011)
parent_preserve(prod_wheel,prod)

# Choke inline spool and vertical bonnet/wheel, matching the procedural tree's +X arm.
cyl('Choke_Connecting_Spool',(.535,0,.950),.056,.090,steel,'X',16,.002)
x_flange('Choke_Inlet_Flange',.545,.950,.096,.039,.026,8)
cyl('Choke_Valve_Body',(.615,0,.950),.068,.120,steel,'X',24,.004)
cyl('Choke_Bonnet',(.615,0,1.044),.052,.068,machined,'Z',16,.004)
cyl('Choke_Indicator_Barrel',(.615,0,1.094),.027,.050,steel,'Z',20,.002)
cyl('Choke_Adjusting_Stem',(.615,0,1.142),.011,.050,machined,'Z',14,.001)
choke=group_parts('Tree_Choke_Angled',lambda n:n.startswith('Choke_'),(.615,0,.950))
choke_wheel=four_spoke_wheel('Tree_Choke_Wheel',(.615,0,1.174),.082,yellow,'Z',.010)
parent_preserve(choke_wheel,choke)
x_flange('Choke_Elbow_Inlet_Flange',.686,.950,.092,.039,.024,8)

def elbow_mesh(name,start,end_control1,end_control2,end,radius):
    p0,p1,p2,p3=map(Vector,(start,end_control1,end_control2,end)); centers=[]; count=12; sides=10
    for i in range(count+1):
        t=i/count; u=1-t
        centers.append(p0*u**3+p1*3*u*u*t+p2*3*u*t*t+p3*t**3)
    verts=[]
    for i,c in enumerate(centers):
        tangent=(centers[min(i+1,count)]-centers[max(i-1,0)]).normalized()
        u=tangent.cross(Vector((0,1,0))).normalized(); v=tangent.cross(u).normalized()
        for j in range(sides):
            a=2*math.pi*j/sides; q=c+radius*(math.cos(a)*u+math.sin(a)*v); verts.append(tuple(q))
    faces=[]
    for i in range(count):
        for j in range(sides):
            a=i*sides+j; b=i*sides+(j+1)%sides
            faces.append((a,b,b+sides,a+sides))
    faces.extend([tuple(range(sides-1,-1,-1)),tuple(count*sides+j for j in range(sides))])
    mesh=bpy.data.meshes.new(name+'Mesh'); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj); finish(obj,steel,0,True); return obj

elbow_mesh('Flow_Elbow_Swept_Tube',(.698,0,.950),(.755,0,.950),(.832,0,.910),(.832,0,.820),.046)
cyl('Flow_Elbow_Downleg',(.832,0,.765),.046,.110,steel,'Z',24,.002)
ring('Flowline_Outlet_Flange',(.832,0,.710),.082,.032,.026,machined,24,.001)
hardware('Flowline_Outlet_Fastener',(.832,0,.710),.066,6,'Z',.050)
group_parts('Tree_Flow_Elbow',lambda n:n.startswith(('Flow_Elbow_','Flowline_Outlet_','Flowline_Outlet_Fastener_')),(.832,0,.820))

# 7) Upper swab valve and a large front-facing handwheel.
ring('Swab_Lower_Flange',(0,0,1.205),.150,.039,.030,machined,24)
ring('Swab_Valve_Body',(0,0,1.345),.120,.039,.250,steel,24)
ring('Swab_Upper_Flange',(0,0,1.485),.150,.039,.030,machined,24)
hardware('Swab_Lower_Fastener',(0,0,1.205),.119,6,'Z',.055)
hardware('Swab_Upper_Fastener',(0,0,1.485),.119,6,'Z',.055)
cyl('Swab_Bonnet',(0,-.130,1.345),.066,.084,steel,'Y',16,.003)
cyl('Swab_Stem',(0,-.193,1.345),.014,.070,machined,'Y',14,.002)
group_parts('Tree_Swab_Valve',lambda n:n.startswith('Swab_'),(0,0,1.345))
swab_wheel=four_spoke_wheel('Tree_Swab_Wheel',(0,-.245,1.345),.118,yellow,'Y',.012)

# 8) Domed top cap, lifting eye, and compact side/top pressure gauge.
ring('Cap_Base_Flange',(0,0,1.505),.160,.039,.040,machined,24)
hardware('Cap_Base_Fastener',(0,0,1.505),.133,6,'Z',.070)
cone('Cap_Domed_Housing',(0,0,1.585),.125,.082,.120,steel,24)
cyl('Cap_Top_Plug',(0,0,1.650),.042,.020,machined,'Z',20,.002)
torus('Cap_Lifting_Eye',(0,0,1.695),.027,.006,machined,'Y')
group_parts('Tree_Cap',lambda n:n.startswith(('Cap_','Tree_Cap')),(0,0,1.585))
cyl('Gauge_Stem',(.103,-.070,1.620),.012,.055,machined,'Y',14,.002)
gauge('Gauge_Pressure',(.103,-.101,1.620),.035,'Y')
group_parts('Tree_Pressure_Gauge',lambda n:n.startswith('Gauge_'),(.103,-.121,1.620))

parent_preserve(lmv_wheel,bpy.data.objects['Tree_Master_Lower'])
interactive=['Tree_Adapter_Flange','Tree_Master_Lower','Tree_Master_Lower_Wheel','Tree_Master_Upper','Tree_Master_Upper_Actuator','Tree_Flow_Cross','Tree_Cross_Pressure_Port','Tree_Wing_Kill','Tree_Wing_Kill_Wheel','Tree_Wing_Prod','Tree_Wing_Prod_Wheel','Tree_Choke_Angled','Tree_Choke_Wheel','Tree_Flow_Elbow','Tree_Swab_Valve','Tree_Swab_Wheel','Tree_Cap','Tree_Pressure_Gauge']
export_asset('xmas_tree',root,1.74,{'name':'Surface Production Wellhead Tree (representative vertical SSV tree)','category':'surface_production','interactiveParts':interactive,'massKg':1250,'maxWorkingPressurePsi':10000,'testPressurePsi':15000,'maxTemperatureC':121,'boreDiameterIn':3.125,'yieldStrengthPsi':75000,'materialGrade':'Representative forged alloy steel; grade to project specification','operatingLimits':{'chokeSize64thsMin':8,'chokeSize64thsMax':64},'confidence':'representative; pressure class, material class, and dimensions require project/OEM specification'})
