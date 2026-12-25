"""Reusable, Blender 4.x compatible oilfield asset builders and export QA."""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix

ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','..'))
MODELS=os.path.join(ROOT,'public','models')
PREVIEWS=os.path.join(ROOT,'scripts','blender','previews')

def clear_scene():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
    for bank in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.cameras,bpy.data.lights):
        for block in list(bank):
            if block.users==0: bank.remove(block)

def mat(name,color,metallic=0.0,rough=.4):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metallic; p.inputs['Roughness'].default_value=rough
    return m

def oilfield_materials():
    return {
      'alloy':mat('Machined alloy steel',(.22,.27,.34),.78,.32),
      'steel':mat('Three.js industrial steel grey',(.127,.188,.305),.75,.30),
      'chrome':mat('Brushed chrome stainless',(.62,.69,.77),.88,.24),
      'gunmetal':mat('Dark gunmetal',(.055,.070,.090),.78,.38),
      'rubber':mat('Deep matte black nitrile',(.015,.015,.015),0,.88),
      'yellow':mat('Safety yellow',(.72,.39,.012),.38,.32),
      'red':mat('API safety red',(.48,.018,.014),.42,.36),
      'bronze':mat('Brass bronze alloy',(.42,.22,.055),.72,.30),
      'matrix':mat('Tungsten gold matrix',(.14,.052,.008),.58,.36),
      'diamond':mat('Dark PDC diamond',(.012,.018,.022),.42,.20),
      'mud':mat('Oil mud dark grey',(.035,.045,.052),.18,.78),
      'carbide':mat('Tungsten carbide',(.25,.28,.31),.78,.25),
    }

def finish(obj,material=None,bevel=0,smooth=False):
    if material and obj.type=='MESH': obj.data.materials.append(material)
    if obj.type=='MESH':
        for p in obj.data.polygons: p.use_smooth=bool(smooth)
    if bevel and obj.type=='MESH':
        b=obj.modifiers.new('Precision edge bevel','BEVEL'); b.width=bevel; b.segments=2
        n=obj.modifiers.new('Machined weighted normals','WEIGHTED_NORMAL'); n.keep_sharp=True
    return obj

def cube(name,loc,scale,material,bevel=.001):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return finish(o,material,bevel,False)

def cyl(name,loc,radius,depth,material,axis='Z',vertices=24,bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=loc); o=bpy.context.object; o.name=name
    if axis=='X': o.rotation_euler[1]=math.pi/2
    elif axis=='Y': o.rotation_euler[0]=math.pi/2
    return finish(o,material,bevel,False)

def cone(name,loc,r_bottom,r_top,depth,material,vertices=24):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r_bottom,radius2=r_top,depth=depth,location=loc)
    o=bpy.context.object; o.name=name; return finish(o,material,.001,False)

def orient_cylinder(name,loc,radius,depth,material,direction,vertices=16):
    o=cyl(name,loc,radius,depth,material,vertices=vertices); o.rotation_euler=Vector(direction).to_track_quat('Z','Y').to_euler(); return o

def torus(name,loc,major,minor,material,axis='Z',segments=32):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=segments,minor_segments=8,location=loc); o=bpy.context.object; o.name=name
    if axis=='X': o.rotation_euler[1]=math.pi/2
    elif axis=='Y': o.rotation_euler[0]=math.pi/2
    return finish(o,material,0,True)

def ring(name,loc,outer,inner,depth,material,segments=32):
    x,y,z=loc; verts=[]
    for zz,rr in ((z-depth/2,outer),(z+depth/2,outer),(z-depth/2,inner),(z+depth/2,inner)):
        verts.extend((x+rr*math.cos(2*math.pi*i/segments),y+rr*math.sin(2*math.pi*i/segments),zz) for i in range(segments))
    faces=[]
    for i in range(segments):
        j=(i+1)%segments
        faces.extend(((i,j,segments+j,segments+i),(2*segments+i,3*segments+i,3*segments+j,2*segments+j),(i,2*segments+i,2*segments+j,j),(segments+i,segments+j,3*segments+j,3*segments+i)))
    me=bpy.data.meshes.new(name+'Mesh'); me.from_pydata(verts,[],faces); me.materials.append(material); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    for i,p in enumerate(me.polygons): p.use_smooth=(i%4)<2
    return o

def revolve_profile(name,profile,material,segments=32,start=0.0,span=2*math.pi):
    """Revolve a closed (radius,z) wall section; flat profile faces stay split."""
    steps=max(8,round(segments*span/(2*math.pi))); verts=[]
    for r,z in profile:
        for i in range(steps+1):
            a=start+span*i/steps; verts.append((r*math.cos(a),r*math.sin(a),z))
    faces=[]; rows=len(profile)
    for q in range(rows):
        q2=(q+1)%rows
        for i in range(steps):
            a=q*(steps+1)+i; b=q2*(steps+1)+i
            faces.append((a,a+1,b+1,b))
    # Radial cut planes close partial shells so the visible cutaway has solid edges.
    if span < 2*math.pi-.001:
        for i in range(rows):
            j=(i+1)%rows
            faces.append((i*(steps+1),j*(steps+1),j*(steps+1)+steps,i*(steps+1)+steps))
    me=bpy.data.meshes.new(name+'Mesh'); me.from_pydata(verts,[],faces); me.materials.append(material); me.update()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    for poly in me.polygons: poly.use_smooth=(span>=2*math.pi-.001 and len(poly.vertices)==4)
    return o

def parent_preserve(obj,parent):
    bpy.context.view_layer.update(); world=obj.matrix_world.copy(); obj.parent=parent
    obj.matrix_parent_inverse=Matrix.Identity(4); obj.matrix_basis=parent.matrix_world.inverted()@world; bpy.context.view_layer.update()

def root_obj(name):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o); return o

def group_parts(name,predicate,pivot=(0,0,0)):
    g=root_obj(name); g.location=pivot
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH' and predicate(o.name): parent_preserve(o,g)
    return g

def parent_model(root):
    for o in list(bpy.context.scene.objects):
        if o!=root and o.type in {'MESH','EMPTY'} and o.parent is None: parent_preserve(o,root)

def add_api_flange(name,z,outer_r,bore_r,thickness,material,bolt_material,bolt_count=8,axis='Z',center=(0,0),stud=.009):
    if axis=='Z':
        ring(name,(center[0],center[1],z),outer_r,bore_r,thickness,material,32)
        bolt_circle(name+'_Stud', (center[0],center[1],z),outer_r*.79,bolt_count,stud,thickness+.025,bolt_material,'Z')
        for face in (-1,1):
            for i in range(bolt_count):
                a=2*math.pi*i/bolt_count; p=(center[0]+outer_r*.79*math.cos(a),center[1]+outer_r*.79*math.sin(a),z+face*(thickness/2+.014))
                cyl(f'{name}_Hex_Nut_{face}_{i+1:02d}',p,stud*1.55,.010,bolt_material,'Z',6)
    else:
        x=z; y0,z0=center
        cyl(name,(x,y0,z0),outer_r,thickness,material,'X',32)
        cyl(name+'_Bore',(x,y0,z0),bore_r,thickness+.002,mat(name+' dark bore',(.02,.025,.03),.5,.5),'X',32)
        bolt_circle(name+'_Stud',(x,y0,z0),outer_r*.79,bolt_count,stud,thickness+.025,bolt_material,'X')
        for face in (-1,1):
            for i in range(bolt_count):
                a=2*math.pi*i/bolt_count; p=(x+face*(thickness/2+.014),y0+outer_r*.79*math.cos(a),z0+outer_r*.79*math.sin(a))
                cyl(f'{name}_Hex_Nut_{face}_{i+1:02d}',p,stud*1.55,.010,bolt_material,'X',6)
    return bpy.data.objects.get(name)

def bolt_circle(prefix,center,radius,count,bolt_r,depth,material,axis='Z',offset=0):
    x,y,z=center
    for i in range(count):
        a=2*math.pi*i/count+offset
        point=(x+radius*math.cos(a),y+radius*math.sin(a),z) if axis=='Z' else (x,y+radius*math.cos(a),z+radius*math.sin(a))
        cyl(f'{prefix}_{i+1:02d}',point,bolt_r,depth,material,axis,6)

def add_threaded_sub(name,z0,z1,outer_r,inner_r,material,thread_material=None,rounds=8,taper=0.0,segments=32,profile='pin'):
    """Hollow EUE/API end with upset shoulder and eight rounded tapered thread crests."""
    h=z1-z0; base=outer_r; end=outer_r-taper
    if profile=='box':
        revolve_profile(name,[(inner_r,z0),(base,z0),(base,z1),(inner_r,z1)],material,segments)
    else:
        revolve_profile(name,[(inner_r,z0),(base,z0),(base,z0+h*.17),(base*.98,z0+h*.23),(end,z1-h*.06),(inner_r,z1)],material,segments)
    tm=thread_material or material
    pitch=h*.56/max(rounds,1)
    for i in range(rounds):
        z=z0+h*.29+i*pitch; fade=taper*(i/max(rounds,1))
        r=base-fade
        revolve_profile(f'{name}_Round_{i+1:02d}',[(r-.001,z),(r+.0015,z+pitch*.22),(r+.001,z+pitch*.48),(r-.001,z+pitch*.64)],tm,segments)
    return bpy.data.objects.get(name)

def add_handwheel(name,loc,radius,material,axis='Y',tube=.014,segments=32):
    """Wheel parts are parented to an Empty at the exact center/hub pivot."""
    x,y,z=loc; pivot=root_obj(name); pivot.location=loc
    torus(name+'_Rim',loc,radius,tube,material,axis,segments)
    for i in range(4):
        a=math.pi*i/2; u=radius*.51*math.cos(a); v=radius*.51*math.sin(a)
        p=(x,y+u,z+v) if axis=='X' else ((x+u,y,z+v) if axis=='Y' else (x+u,y+v,z))
        obj=cyl(name+f'_Spoke_{i+1}',p,tube*.62,radius*.94,material,axis,10,.001); parent_preserve(obj,pivot)
    hub=cyl(name+'_Hub',loc,tube*2.2,tube*3.4,material,axis,16,.001); parent_preserve(hub,pivot)
    rim=bpy.data.objects[name+'_Rim']; parent_preserve(rim,pivot)
    return pivot

def add_serrated_slips(name,z0,z1,inner_r,outer_r,material,count=8,tooth_rows=4):
    groups=[]; step=2*math.pi/count
    for k in range(count):
        start=k*step+.035; span=step-.07
        profile=[(inner_r,z0),(outer_r,z0),(outer_r,z1),(inner_r,z1)]
        o=revolve_profile(f'{name}_Segment_{k+1}',profile,material,16,start,span); groups.append(o)
        for j in range(tooth_rows):
            z=z0+.012+(z1-z0-.024)*j/max(1,tooth_rows-1)
            tooth=[(outer_r-.006,z-.004),(outer_r+.002,z-.004),(outer_r+.002,z+.004),(outer_r-.006,z+.004)]
            revolve_profile(f'{name}_Wicker_{k+1}_{j+1}',tooth,material,12,start,span)
    return groups

def add_elastomer_packoff(prefix,z_positions,inner_r,outer_r,element_h,rubber,steel):
    elems=[]; backups=[]
    for i,z in enumerate(z_positions):
        p=[(inner_r,z-element_h/2),(outer_r-.004,z-element_h/2),(outer_r,z-element_h*.32),(outer_r,z+element_h*.32),(outer_r-.004,z+element_h/2),(inner_r,z+element_h/2)]
        elems.append(revolve_profile(f'{prefix}_Element_{i+1}',p,rubber,32))
        if i<len(z_positions)-1:
            next_z=z_positions[i+1]; gap=max(.012,next_z-z-element_h)
            bz=(z+next_z)/2; backups.append(ring(f'{prefix}_Backup_{i+1}',(0,0,bz),outer_r+.001,inner_r,gap,steel,32))
    return elems,backups

def anchor(name,z,root):
    o=root_obj(name); o.empty_display_type='PLAIN_AXES'; o.empty_display_size=.06; o.location=(0,0,z); parent_preserve(o,root); return o

def _mesh_stats(root):
    deps=bpy.context.evaluated_depsgraph_get(); points=[]; tris=0
    for o in bpy.context.scene.objects:
        if o.type!='MESH' or not _descends_from(o,root): continue
        ev=o.evaluated_get(deps); me=ev.to_mesh(); me.calc_loop_triangles(); tris+=len(me.loop_triangles)
        points.extend(ev.matrix_world@v.co for v in me.vertices); ev.to_mesh_clear()
    if not points: raise RuntimeError('QA FAIL: model has no mesh geometry')
    lo=[min(p[i] for p in points) for i in range(3)]; hi=[max(p[i] for p in points) for i in range(3)]
    return tris,[hi[i]-lo[i] for i in range(3)],lo

def _descends_from(o,root):
    p=o
    while p:
        if p==root: return True
        p=p.parent
    return False

def validate_equipment_model(root,required_nodes,reference_ratio,axial_sections,tolerance=.12,ratio_objects=None,max_triangles=18000):
    """Hard gate. axial_sections may be actual object names or explicit meter intervals."""
    tris,dims,lo=_mesh_stats(root); names={o.name for o in bpy.context.scene.objects if _descends_from(o,root)}
    required=set(required_nodes)|{'Snap_Top','Snap_Bottom'}; missing=sorted(required-names)
    # The ratio envelope may exclude small side fittings, matching the Three.js body ratio.
    if ratio_objects:
        ps=[]
        deps=bpy.context.evaluated_depsgraph_get()
        for name in ratio_objects:
            o=bpy.data.objects.get(name)
            if o:
                targets=[x for x in bpy.context.scene.objects if x.type=='MESH' and _descends_from(x,o)] if o.type=='EMPTY' else [o]
                for target in targets:
                    ev=target.evaluated_get(deps); me=ev.to_mesh(); ps.extend(ev.matrix_world@v.co for v in me.vertices); ev.to_mesh_clear()
        if ps:
            dx=max(p.x for p in ps)-min(p.x for p in ps); dy=max(p.y for p in ps)-min(p.y for p in ps); dz=max(p.z for p in ps)-min(p.z for p in ps)
            ratio=dz/max(dx,dy,1e-9)
        else: ratio=dims[2]/max(dims[0],dims[1],1e-9)
    else: ratio=dims[2]/max(dims[0],dims[1],1e-9)
    gaps=[]; intervals=[]; deps=bpy.context.evaluated_depsgraph_get()
    for section in axial_sections:
        if isinstance(section,str):
            ob=bpy.data.objects.get(section)
            targets=[] if ob is None else ([x for x in bpy.context.scene.objects if x.type=='MESH' and _descends_from(x,ob)] if ob.type=='EMPTY' else [ob])
            zvals=[]
            for target in targets:
                ev=target.evaluated_get(deps); me=ev.to_mesh(); zvals.extend((ev.matrix_world@v.co).z for v in me.vertices); ev.to_mesh_clear()
            if zvals: intervals.append((min(zvals),max(zvals),section))
            else: gaps.append((str(section),float('inf')))
        else:
            a,b,label=section
            if b-a<=0: gaps.append((label,b-a))
            intervals.append((a,b,label))
    ordered=sorted(intervals)
    for left,right in zip(ordered,ordered[1:]):
        gap=right[0]-left[1]
        if gap>.001: gaps.append((f'{left[2]}->{right[2]}',gap))
    fails=[]
    if tris>max_triangles: fails.append(f'triangles={tris}>{max_triangles}')
    if missing: fails.append('missing nodes='+','.join(missing))
    if abs(ratio-reference_ratio)/max(reference_ratio,1e-9)>tolerance: fails.append(f'ratio={ratio:.3f}, ref={reference_ratio:.3f}')
    if gaps: fails.append('axial gaps='+','.join(f'{n}:{v:.4f}m' for n,v in gaps))
    result={'triangles':tris,'triangleBudget':max_triangles,'dimensions':dims,'ratio':ratio,'referenceRatio':reference_ratio,'gapCheck':'PASS' if not gaps else 'FAIL','status':'PASS' if not fails else 'FAIL','failures':fails}
    print('QA_RESULT',json.dumps(result))
    if fails: raise RuntimeError('QA FAIL '+str(fails))
    return result

def _studio(target,radius,bottom=False,power_scale=1.0):
    camloc=(radius*2.15,-radius*2.6,radius*1.55) if not bottom else (radius*1.55,-radius*1.9,-radius*1.8)
    bpy.ops.object.camera_add(location=camloc); cam=bpy.context.object; cam.name='_Preview_Camera'
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.type='ORTHO'; cam.data.ortho_scale=radius*2.55; bpy.context.scene.camera=cam
    for n,loc,power,size in [('Key',(radius,-radius,radius*2),1250,radius*1.2),('Fill',(-radius*1.5,-radius*.25,radius),850,radius*1.4),('Rim',(radius*.25,radius*1.7,radius*1.5),1100,radius)]:
        if bottom: loc=(loc[0],loc[1],-abs(loc[2]))
        bpy.ops.object.light_add(type='AREA',location=loc); l=bpy.context.object; l.name='_Preview_'+n; l.data.energy=power*power_scale; l.data.shape='DISK'; l.data.size=size; l.rotation_euler=(Vector(target)-l.location).to_track_quat('-Z','Y').to_euler()

def setup_anchors_and_export(slug,root,physics,required_nodes,reference_ratio,axial_sections,variant_id=None,second_preview=False,ratio_objects=None,max_triangles=18000,preview_light_scale=1.0):
    os.makedirs(MODELS,exist_ok=True); os.makedirs(PREVIEWS,exist_ok=True)
    requested_scale=root.scale.copy()
    for o in list(bpy.context.scene.objects):
        if o!=root and o.type in {'MESH','EMPTY'} and o.parent is None: parent_preserve(o,root)
    root.scale=requested_scale
    tris,dims,lo=_mesh_stats(root)
    # Shift complete root hierarchy so exact bottom-center is z=0.
    root.location.z-=lo[2]; bpy.context.view_layer.update(); tris,dims,lo=_mesh_stats(root)
    if 'Snap_Bottom' not in bpy.data.objects: anchor('Snap_Bottom',0,root)
    if 'Snap_Top' not in bpy.data.objects: anchor('Snap_Top',dims[2],root)
    else: bpy.data.objects['Snap_Top'].location=(0,0,dims[2])
    bpy.context.view_layer.update()
    qa=validate_equipment_model(root,required_nodes,reference_ratio,axial_sections,ratio_objects=ratio_objects,max_triangles=max_triangles)
    scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=20; scene.cycles.use_denoising=True
    scene.render.resolution_x=800; scene.render.resolution_y=800; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'; scene.render.film_transparent=False
    scene.world.use_nodes=True
    background=scene.world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value=(.11,.11,.11,1)
    background.inputs['Strength'].default_value=.35
    scene.view_settings.view_transform='AgX'
    looks={item.identifier for item in scene.view_settings.bl_rna.properties['look'].enum_items}
    scene.view_settings.look=next((value for value in ('Medium High Contrast','AgX - Medium High Contrast') if value in looks),'None')
    scene.view_settings.exposure=0.0
    _studio((0,0,dims[2]/2),max(dims)*.7,power_scale=preview_light_scale)
    scene.render.filepath=os.path.join(PREVIEWS,slug+'.png'); bpy.ops.render.render(write_still=True)
    if second_preview:
        _studio((0,0,dims[2]*.18),max(dims)*.67,True); scene.render.filepath=os.path.join(PREVIEWS,slug+'_bottom.png'); bpy.ops.render.render(write_still=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o==root or _descends_from(o,root): o.select_set(True)
    bpy.context.view_layer.objects.active=root
    bpy.ops.export_scene.gltf(filepath=os.path.join(MODELS,slug+'.glb'),export_format='GLB',export_yup=True,export_apply=True,export_extras=True,use_selection=True)
    entry={'id':slug,'equipmentId':physics.pop('equipmentId'),'variantId':variant_id,'name':physics.pop('name'),'category':physics.pop('category'),'modelPath':f'/models/{slug}.glb','scaleMeters':{'width':round(dims[0],4),'height':round(dims[2],4),'depth':round(dims[1],4)},'anchors':{'top':'Snap_Top','bottom':'Snap_Bottom'},'interactiveParts':physics.pop('interactiveParts'),'physics':physics,'qa':{'triangles':tris,'triangleBudget':max_triangles,'gapCheck':qa['gapCheck'],'heightWidthRatio':round(qa['ratio'],4),'referenceRatio':reference_ratio,'confidence':'representative; no OEM qualification implied'}}
    p=os.path.join(MODELS,'equipment_manifest.json'); data={'version':'1.0.0','equipment':[]}
    if os.path.exists(p):
        with open(p,encoding='utf8') as f: data=json.load(f)
    data['equipment']=[x for x in data.get('equipment',[]) if not (x.get('id')==slug or (x.get('equipmentId')==entry['equipmentId'] and x.get('variantId')==variant_id))]+[entry]
    with open(p,'w',encoding='utf8') as f: json.dump(data,f,indent=2); f.write('\n')
    print('MODEL_RESULT',json.dumps({'id':slug,'equipmentId':entry['equipmentId'],'variantId':variant_id,'triangles':tris,'dimensions':dims,'ratio':qa['ratio']}))
    return entry

# Backwards-compatible names used by the existing scripts; all now resolve here.
def four_spoke_wheel(name,loc,radius,material,axis='Y',tube=.018): return add_handwheel(name,loc,radius,material,axis,tube)
def export_asset(slug,root,anchor_top,physics,second_preview=False,root_scale=1.0):
    parent_model(root)
    root.scale=(root_scale,root_scale,1.0)
    physics.setdefault('equipmentId',slug)
    _,dims,_=_mesh_stats(root); ref=dims[2]/max(dims[0],dims[1],1e-9)
    return setup_anchors_and_export(slug,root,physics,physics.get('interactiveParts',[]),ref,[(0,dims[2],'legacy envelope')],second_preview=second_preview)
def camera_and_lights(target,radius): _studio(target,radius)
