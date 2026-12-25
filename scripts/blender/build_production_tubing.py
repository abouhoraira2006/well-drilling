"""Build the four API EUE production tubing size variants."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

VARIANTS=[
 ('2-3/8"',.0603,.0510,.0659,.0778,.080,.880),
 ('2-7/8"',.0730,.0620,.0786,.0932,.085,.890),
 ('3-1/2"',.0889,.0760,.0953,.1143,.090,.900),
 ('4-1/2"',.1143,.1003,.1207,.1413,.100,.920),
]
def slug_for(size): return {'2-3/8"':'production_tubing_2_3_8','2-7/8"':'production_tubing_2_7_8','3-1/2"':'production_tubing_3_1_2','4-1/2"':'production_tubing_4_1_2'}[size]

for nominal,body_od,bore,upset_od,coupling_od,conn,total in VARIANTS:
    clear_scene(); m=oilfield_materials(); root=root_obj('Production_Tubing_'+nominal.replace('/','_')+'_Root')
    body_len=.720; body_r=body_od/2; bore_r=bore/2; upset_r=upset_od/2; coupling_r=coupling_od/2
    add_threaded_sub('Tubing_Coupling',0,conn,coupling_r,bore_r,m['steel'],m['chrome'],8,.001,32,'box')
    revolve_profile('Tubing_Outer_Housing',[(bore_r,conn),(upset_r,conn),(body_r,conn+.022),(body_r,total-conn-.022),(upset_r,total-conn),(bore_r,total-conn)],m['steel'],32)
    pin_start=conn+body_len
    add_threaded_sub('Tubing_EUE_Upper_Pin',pin_start,total,upset_r,bore_r,m['alloy'],m['chrome'],8,.0018,32,'pin')
    # Honed cutaway reveals real wall thickness, upset shoulders and continuous bore.
    ring('Tubing_Inner_Bore_Liner',(0,0,total/2),bore_r+.0008,bore_r,.68,m['gunmetal'],32)
    required=['Tubing_Outer_Housing','Tubing_Coupling','Tubing_EUE_Upper_Pin','Tubing_Inner_Bore_Liner']
    ratio=total/coupling_od
    p={'equipmentId':'production-tubing','name':'API EUE Production Tubing '+nominal,'category':'completion_downhole','interactiveParts':required,'nominalSize':nominal,'odIn':body_od/.0254,'idIn':bore/.0254,'couplingOdIn':coupling_od/.0254,'wallThicknessIn':(body_od-bore)/2/.0254,'massKg':None,'maxWorkingPressurePsi':None,'burstPressurePsi':None,'collapsePressurePsi':None,'yieldStrengthPsi':None,'maxTensileLoadKips':None,'maxTemperatureC':None,'materialGrade':'Representative API 5CT dimensional form; grade and ratings not asserted','sourceBuilderHWRatio':round(ratio,4),'documentedTableHWRatio':18.63 if nominal=='2-7/8"' else None,'ratingStatus':'Not asserted; source explicitly says no collapse/burst rating'}
    setup_anchors_and_export(slug_for(nominal),root,p,required,ratio,['Tubing_Coupling','Tubing_Outer_Housing','Tubing_EUE_Upper_Pin'],variant_id=nominal,ratio_objects=['Tubing_Coupling','Tubing_Outer_Housing','Tubing_EUE_Upper_Pin'])
