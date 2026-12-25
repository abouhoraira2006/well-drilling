"""Build an inert, closed hollow-carrier perforating-gun section (60-degree phasing)."""
import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *
from lib.batch2_parts import radial_disc,polyline_tube

clear_scene(); m=oilfield_materials(); root=root_obj('Perforating_Gun_Root')
outer=.051; bore=.038; length=1.400
# Complete 360-degree carrier pressure shell with internal bore and flush tandem ends.
add_threaded_sub('PerfGun_Lower_Tandem_Sub',0,.080,.055,.038,m['alloy'],m['chrome'],6,.0015,24,'box')
revolve_profile('PerfGun_Outer_Housing',[(bore,.080),(outer,.080),(outer,1.320),(bore,1.320)],m['gunmetal'],32)
add_threaded_sub('PerfGun_Upper_Firing_Head',1.320,1.400,.055,.038,m['alloy'],m['chrome'],6,.002,24,'pin')
for z in (.055,.065,1.335,1.345): ring(f'PerfGun_O_Ring_Groove_{int(z*1000)}',(0,0,z),.054,.050,.004,m['rubber'],24)
# Tapered solid bull plug closes the lower end while preserving the central bore above it.
cone('PerfGun_Bull_Plug_Nose',(0,0,.040),.052,.030,.080,m['steel'],32)
ring('PerfGun_Bull_Plug_Shoulder',(0,0,.078),.055,.030,.022,m['chrome'],32)

# Six phased recessed scallop seats per station; each station advances 60 degrees.
stations=(.300,.540,.780,1.020)
for row,z in enumerate(stations):
    station_phase=math.radians(60*row)
    for col in range(6):
        a=station_phase+math.radians(60*col)
        radial_disc(f'PerfGun_Scallop_{row+1}_{col+1}',a,z,.010,.002,.050,m['mud'],20)
        radial_disc(f'PerfGun_Scallop_Lip_{row+1}_{col+1}',a,z,.012,.0015,.051,m['chrome'],24)

# Inert internal charge carrier, diagrammatic conical cases, copper liners, and accent cord.
carrier=cyl('PerfGun_Charge_Carrier',(0,0,.700),.010,1.120,m['alloy'],'Z',20)
charges=root_obj('PerfGun_Shaped_Charges')
for row,z in enumerate(stations):
    a0=math.radians(60*row)
    for col in range(6):
        a=a0+math.radians(60*col); direction=Vector((math.cos(a),math.sin(a),0))
        pos=direction*.020+Vector((0,0,z))
        case=cone(f'PerfGun_Inert_Charge_Case_{row+1}_{col+1}',tuple(pos),.009,.003,.026,m['carbide'],16)
        case.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
        liner=cone(f'PerfGun_Copper_Liner_{row+1}_{col+1}',tuple(pos+direction*.012),.006,.001,.012,m['bronze'],14)
        liner.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
        parent_preserve(case,charges); parent_preserve(liner,charges)
polyline_tube('PerfGun_Detonating_Cord',[(0,0,.120),(0,0,1.280)],.003,m['red'],1)
required=['PerfGun_Outer_Housing','PerfGun_Lower_Tandem_Sub','PerfGun_Upper_Firing_Head','PerfGun_Bull_Plug_Nose','PerfGun_Scallop_1_1','PerfGun_Shaped_Charges','PerfGun_Copper_Liner_1_1','PerfGun_Detonating_Cord']
physics={'equipmentId':'perforating-gun','name':'Hollow-Carrier Perforating Gun','category':'completion_downhole','interactiveParts':required,'odIn':102/25.4,'idIn':76/25.4,'connectionOdIn':110/25.4,'phaseAngleDeg':60,'chargeStations':4,'portsPerStation':6,'massKg':None,'maxWorkingPressurePsi':None,'burstPressurePsi':None,'collapsePressurePsi':None,'yieldStrengthPsi':None,'maxTemperatureC':None,'materialGrade':'Representative alloy steel carrier and inert metallic charge envelopes; no grade asserted','ratingStatus':'Inert representative geometry only; no firing, explosive, penetration, pressure, or OEM rating is represented'}
setup_anchors_and_export('perforating_gun',root,physics,required,13.73,['PerfGun_Lower_Tandem_Sub','PerfGun_Outer_Housing','PerfGun_Upper_Firing_Head'],variant_id='hollow-carrier-60deg-phasing',ratio_objects=['PerfGun_Lower_Tandem_Sub','PerfGun_Outer_Housing','PerfGun_Upper_Firing_Head'])
