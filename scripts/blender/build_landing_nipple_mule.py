"""Build the documented landing-nipple and mule-shoe model variants."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

def landing_nipple():
    clear_scene(); m=oilfield_materials(); root=root_obj('Landing_Nipple_Root')
    # 560 mm hollow body; the cutaway is a closed 270-degree shell window.
    add_threaded_sub('Nipple_Lower_EUE_Sub',0,.070,.077,.038,m['alloy'],m['chrome'],8,.002,32,'box')
    revolve_profile('Nipple_Outer_Housing',[(.0435,.070),(.073,.070),(.073,.490),(.0435,.490)],m['steel'],32)
    revolve_profile('Nipple_Honed_Seal_Bore',[(.03875,.132),(.0435,.132),(.0435,.394),(.03875,.394)],m['chrome'],32)
    revolve_profile('Nipple_NoGo_Shoulder_XN',[(.0355,.394),(.0435,.394),(.044,.406),(.044,.420),(.0355,.420)],m['chrome'],32)
    revolve_profile('Nipple_Lock_Profile',[(.0435,.424),(.040,.432),(.040,.442),(.047,.450),(.047,.462),(.040,.470),(.040,.480),(.045,.488),(.045,.498),(.0435,.506)],m['carbide'],32)
    add_threaded_sub('Nipple_Upper_EUE_Sub',.490,.560,.077,.038,m['alloy'],m['chrome'],8,.002,32,'pin')
    required=['Nipple_Outer_Housing','Nipple_Honed_Seal_Bore','Nipple_NoGo_Shoulder_XN','Nipple_Lock_Profile','Nipple_Lower_EUE_Sub','Nipple_Upper_EUE_Sub']
    p={'equipmentId':'landing-nipple-mule','name':'Landing Nipple X/XN','category':'completion_downhole','interactiveParts':required,'odIn':.146/.0254,'idIn':.076/.0254,'lockProfile':'Single representative profile; X+R profiles not combined','massKg':None,'maxWorkingPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel; no OEM grade or qualification asserted','ratingStatus':'Not asserted; source explicitly omits ratings and profile tolerances'}
    setup_anchors_and_export('landing_nipple',root,p,required,3.84,['Nipple_Lower_EUE_Sub','Nipple_Outer_Housing','Nipple_Upper_EUE_Sub'],variant_id='landing-nipple',ratio_objects=['Nipple_Outer_Housing','Nipple_Lower_EUE_Sub','Nipple_Upper_EUE_Sub'])

def mule_shoe():
    clear_scene(); m=oilfield_materials(); root=root_obj('Mule_Shoe_Root')
    # Hollow 45-degree lower lead-in, continuous 340 mm tube, and upper EUE pin.
    revolve_profile('Mule_Shoe_Guide',[(.038,0),(.058,0),(.064,.012),(.073,.070),(.073,.270),(.038,.270)],m['chrome'],32)
    revolve_profile('Mule_Shoe_Outer_Housing',[(.038,.068),(.073,.068),(.073,.270),(.038,.270)],m['steel'],32)
    add_threaded_sub('Mule_Shoe_Upper_EUE_Sub',.270,.340,.077,.038,m['alloy'],m['chrome'],8,.002,32,'pin')
    required=['Mule_Shoe_Outer_Housing','Mule_Shoe_Guide','Mule_Shoe_Upper_EUE_Sub']
    p={'equipmentId':'landing-nipple-mule','name':'Mule Shoe Re-Entry Guide','category':'completion_downhole','interactiveParts':required,'odIn':.146/.0254,'idIn':.076/.0254,'massKg':None,'maxWorkingPressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel; no OEM grade asserted','ratingStatus':'Not asserted; representative guide geometry, not a pressure-rated barrier'}
    setup_anchors_and_export('mule_shoe',root,p,required,2.33,['Mule_Shoe_Guide','Mule_Shoe_Outer_Housing','Mule_Shoe_Upper_EUE_Sub'],variant_id='mule-shoe',ratio_objects=['Mule_Shoe_Guide','Mule_Shoe_Outer_Housing','Mule_Shoe_Upper_EUE_Sub'])

landing_nipple(); mule_shoe()
