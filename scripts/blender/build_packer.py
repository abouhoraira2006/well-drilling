"""Build the three representative production packer variants."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def build(slug,variant,length,od,bore,kind):
    clear_scene(); m=oilfield_materials(); root=root_obj('Packer_'+variant+'_Root'); ri=bore/2
    if kind=='permanent':
        add_threaded_sub('Packer_Bottom_Connection',0,.070,.064,ri,m['alloy'],m['chrome'],8,.002,32,'box')
        revolve_profile('Packer_Mandrel',[(ri,.07),(.046,.07),(.046,.892),(ri,.892)],m['alloy'],32)
        revolve_profile('Packer_Setting_Piston',[(.047,.298),(.056,.298),(.070,.348),(.070,.372),(.060,.384),(.047,.384)],m['steel'],32)
        revolve_profile('Packer_Lower_Cone',[(.047,.214),(.066,.214),(.050,.294),(.047,.294)],m['steel'],32)
        add_serrated_slips('Packer_Slips_Lower',.150,.214,.068,.074,m['carbide'],8,4)
        revolve_profile('Packer_Upper_Cone',[(.047,.702),(.050,.702),(.066,.782),(.047,.782)],m['steel'],32)
        add_serrated_slips('Packer_Slips_Upper',.782,.846,.0665,.074,m['carbide'],8,4)
        add_elastomer_packoff('Packer_Elements',[.456,.546,.636],.047,.074,.064,m['rubber'],m['chrome'])
        group_parts('Packer_Elements',lambda n:n.startswith('Packer_Elements_Element_'),(0,0,.546))
        group_parts('Packer_Backup_Shoes',lambda n:n.startswith('Packer_Elements_Backup_'),(0,0,.546))
        group_parts('Packer_Slips_Lower',lambda n:n.startswith('Packer_Slips_Lower_'),(0,0,.182))
        group_parts('Packer_Slips_Upper',lambda n:n.startswith('Packer_Slips_Upper_'),(0,0,.814))
        revolve_profile('Packer_Millout_Extension',[(.0475,.892),(.064,.892),(.064,.922),(.0475,.922),(.0475,1.09),(.064,1.09),(.064,1.18),(.0475,1.18)],m['chrome'],32)
        add_threaded_sub('Packer_Top_Connection',1.09,1.18,.064,.0475,m['alloy'],m['chrome'],8,.002,32,'pin')
        cone('Packer_Mule_Shoe_Guide',(0,0,.045),.064,.047,.070,m['chrome'],32)
        ratio=7.97; outer_names=['Packer_Bottom_Connection','Packer_Mandrel','Packer_Millout_Extension','Packer_Top_Connection']
        required=['Packer_Outer_Housing','Packer_Mandrel','Packer_Slips_Upper','Packer_Slips_Lower','Packer_Elements','Packer_Millout_Extension','Packer_Mule_Shoe_Guide']
        root_obj('Packer_Outer_Housing')
        sections=['Packer_Bottom_Connection','Packer_Mandrel','Packer_Millout_Extension']
        material='Representative alloy steel and nitrile elastomer; OEM grade not asserted'
    elif kind=='retrievable':
        add_threaded_sub('Packer_Bottom_Connection',0,.070,.064,ri,m['alloy'],m['chrome'],8,.002,32,'box')
        revolve_profile('Packer_Mandrel',[(ri,.07),(.046,.07),(.046,.96),(.054,.96),(.054,1.17),(ri,1.17)],m['alloy'],32)
        add_serrated_slips('Packer_Slips_Lower',.120,.184,.068,.074,m['carbide'],8,4)
        revolve_profile('Packer_Lower_Cone',[(.047,.184),(.066,.184),(.050,.264),(.047,.264)],m['steel'],32)
        revolve_profile('Packer_Hydraulic_Setting_Cylinder',[(.047,.270),(.056,.270),(.070,.316),(.070,.340),(.058,.348),(.047,.348)],m['steel'],32)
        cyl('Packer_Hydraulic_Setting_Port',(.066,0,.308),.004,.012,m['chrome'],'X',16)
        revolve_profile('Packer_Equalization_Sleeve',[(.047,.352),(.054,.352),(.054,.730),(.047,.730)],m['gunmetal'],32)
        for z in (.372,.710):
            for i in range(5):
                a=math.radians(125+i*50); cyl(f'Packer_Bypass_Port_{int(z*1000)}_{i+1}',(.052*math.cos(a),.052*math.sin(a),z),.004,.006,m['gunmetal'],'Z',12)
        add_serrated_slips('Packer_Slips_Upper',.810,.874,.068,.074,m['carbide'],8,4)
        revolve_profile('Packer_Upper_Cone',[(.054,.730),(.050,.730),(.066,.810),(.054,.810)],m['steel'],32)
        add_elastomer_packoff('Packer_Elements',[.455,.535,.615],.054,.074,.056,m['rubber'],m['chrome'])
        group_parts('Packer_Elements',lambda n:n.startswith('Packer_Elements_Element_'),(0,0,.535))
        group_parts('Packer_Backup_Shoes',lambda n:n.startswith('Packer_Elements_Backup_'),(0,0,.535))
        group_parts('Packer_Slips_Lower',lambda n:n.startswith('Packer_Slips_Lower_'),(0,0,.152))
        group_parts('Packer_Slips_Upper',lambda n:n.startswith('Packer_Slips_Upper_'),(0,0,.842))
        revolve_profile('Packer_Shear_Release_Ring',[(.054,.960),(.062,.960),(.062,1.020),(.054,1.020)],m['steel'],32)
        for i in range(8):
            a=2*math.pi*i/8; cyl(f'Packer_Shear_Pin_{i+1}',(.064*math.cos(a),.064*math.sin(a),.990),.004,.018,m['chrome'],'Z',10)
        revolve_profile('Packer_J_Slot_Retrieving_Head',[(.046,1.15),(.064,1.15),(.064,1.24),(.046,1.24)],m['alloy'],32)
        for i in range(3):
            a=2*math.pi*i/3; cube(f'Packer_J_Slot_Groove_{i+1}',(.063*math.cos(a),.063*math.sin(a),1.205),(.006,.018,.050),m['gunmetal'],.001)
        add_threaded_sub('Packer_Top_Connection',1.17,1.24,.064,ri,m['alloy'],m['chrome'],8,.002,32,'pin')
        ratio=8.49; required=['Packer_Outer_Housing','Packer_Mandrel','Packer_Slips_Upper','Packer_Slips_Lower','Packer_Elements','Packer_Hydraulic_Setting_Cylinder','Packer_Shear_Release_Ring','Packer_J_Slot_Retrieving_Head']
        root_obj('Packer_Outer_Housing')
        sections=['Packer_Bottom_Connection','Packer_Mandrel','Packer_J_Slot_Retrieving_Head']; material='Representative alloy steel and nitrile elastomer; OEM grade not asserted'
    else:
        conn=.070; pipe=.052; expanded=.062
        add_threaded_sub('Packer_Bottom_Connection',0,conn,.059,ri,m['alloy'],m['chrome'],8,.002,32,'box')
        revolve_profile('Packer_Base_Pipe',[(ri,conn),(pipe,conn),(pipe,length-conn),(ri,length-conn)],m['alloy'],32)
        add_threaded_sub('Packer_Top_Connection',length-conn,length,.059,ri,m['alloy'],m['chrome'],8,.002,32,'pin')
        revolve_profile('Packer_Elastomer_Sleeve',[(pipe+.001,.20),(expanded-.006,.20),(expanded-.001,.235),(expanded,.295),(expanded,.605),(expanded-.001,.665),(expanded-.006,.70),(pipe+.001,.70)],m['rubber'],32)
        for i in range(10): torus(f'Packer_Swell_Groove_{i+1}',(0,0,.225+i*.05),expanded-.002,.0025,m['gunmetal'],'Z',32)
        revolve_profile('Packer_End_Retainer_Lower',[(pipe,.20),(.064,.20),(.064,.235),(pipe,.245)],m['chrome'],32)
        revolve_profile('Packer_End_Retainer_Upper',[(pipe,.655),(.064,.665),(.064,.70),(pipe,.70)],m['chrome'],32)
        ratio=7.26; required=['Packer_Outer_Housing','Packer_Base_Pipe','Packer_Elastomer_Sleeve','Packer_End_Retainer_Lower','Packer_End_Retainer_Upper']
        group_parts('Packer_Outer_Housing',lambda n:n=='Packer_Elastomer_Sleeve',(0,0,.45))
        sections=['Packer_Bottom_Connection','Packer_Base_Pipe','Packer_Top_Connection']; material='Representative alloy steel and swellable elastomer; OEM grade not asserted'
    physics={'equipmentId':'production-packer','name':variant,'category':'completion_downhole','interactiveParts':required,'odIn':od/.0254,'idIn':bore/.0254,'massKg':None,'maxDifferentialPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':material,'ratingStatus':'Not asserted; repository source supplies no qualified pressure/material ratings'}
    setup_anchors_and_export(slug,root,physics,required,ratio,sections,variant_id=variant,ratio_objects=None)

build('packer_permanent_sealbore','permanent-packer',1.18,.148,.062,'permanent')
build('packer_retrievable','retrievable-packer',1.24,.146,.062,'retrievable')
build('packer_swellable','swellable-packer',.90,.124,.080,'swellable')
