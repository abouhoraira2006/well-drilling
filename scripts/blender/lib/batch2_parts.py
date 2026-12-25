"""Focused reusable helpers for closed Batch 2 pressure and completion assets."""
import bpy, math
from mathutils import Vector
from .oilfield_parts import *

def annulus_x(name,x0,x1,y,z,outer,inner,material,segments=32):
    o=ring(name,(0,0,0),outer,inner,x1-x0,material,segments)
    o.location=((x0+x1)/2,y,z)
    o.rotation_euler[1]=math.pi/2
    return o

def flange_x(name,x,y,z,outer,inner,thickness,steel,bolts,count=8,stud=.007):
    annulus_x(name,x-thickness/2,x+thickness/2,y,z,outer,inner,steel,32)
    for i in range(count):
        a=2*math.pi*i/count
        yy=y+(outer*.78)*math.cos(a); zz=z+(outer*.78)*math.sin(a)
        cyl(f'{name}_Stud_{i+1:02d}',(x,yy,zz),stud,thickness+.024,bolts,'X',6)
        for side in (-1,1):
            cyl(f'{name}_Nut_{side}_{i+1:02d}',(x+side*(thickness/2+.012),yy,zz),stud*1.55,.009,bolts,'X',6)

def flange_y(name,x,y,z,outer,inner,thickness,steel,bolts,count=8,stud=.007):
    o=ring(name,(0,0,0),outer,inner,thickness,steel,32); o.location=(x,y,z); o.rotation_euler[0]=math.pi/2
    for i in range(count):
        a=2*math.pi*i/count; xx=x+outer*.78*math.cos(a); zz=z+outer*.78*math.sin(a)
        cyl(f'{name}_Stud_{i+1:02d}',(xx,y,zz),stud,thickness+.024,bolts,'Y',6)
        for side in (-1,1): cyl(f'{name}_Nut_{side}_{i+1:02d}',(xx,y+side*(thickness/2+.012),zz),stud*1.55,.009,bolts,'Y',6)

def polyline_tube(name,points,radius,material,steps=1):
    curve=bpy.data.curves.new(name+'Path','CURVE'); curve.dimensions='3D'; curve.resolution_u=1
    curve.bevel_depth=radius; curve.bevel_resolution=steps
    spline=curve.splines.new('POLY'); spline.points.add(len(points)-1)
    for p,co in zip(spline.points,points): p.co=(*co,1)
    obj=bpy.data.objects.new(name,curve); bpy.context.collection.objects.link(obj); curve.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
    bpy.ops.object.convert(target='MESH'); obj=bpy.context.object; obj.name=name
    return obj

def helix_points(radius,z0,z1,turns,samples_per_turn=12,phase=0):
    n=max(12,int(turns*samples_per_turn)); out=[]
    for i in range(n+1):
        t=i/n; a=phase+2*math.pi*turns*t
        out.append((radius*math.cos(a),radius*math.sin(a),z0+(z1-z0)*t))
    return out

def radial_disc(name,angle,z,radius,depth,outer_radius,material,vertices=20):
    direction=(math.cos(angle),math.sin(angle),0)
    pos=(outer_radius*direction[0],outer_radius*direction[1],z)
    return orient_cylinder(name,pos,radius,depth,material,direction,vertices)

def set_origin_to(obj,point):
    """Move object origin to the requested world-space mechanical pivot."""
    cursor=bpy.context.scene.cursor.location.copy(); bpy.context.scene.cursor.location=point
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    obj.select_set(False); bpy.context.scene.cursor.location=cursor

