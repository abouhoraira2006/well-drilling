"""Build a representative shifting sliding-side-door circulation sleeve."""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

clear_scene()
steel=mat('SSD machined alloy steel',(.32,.36,.39),.84,.24)
bronze=mat('Bronze-tinted sliding sleeve',(.46,.25,.075),.76,.27)
dark=mat('Flow port recess',(.018,.025,.029),.62,.34)
seal=mat('High-temperature seal ring',(.028,.035,.04),.08,.6)
root=root_obj('SSD_Root')

# Threaded tubing subs and thick upper/lower seal shoulders.
ring('Outer_Bottom_Sub',(0,0,.105),.0575,.036,.21,steel,24)
ring('Outer_Top_Sub',(0,0,1.045),.0575,.036,.21,steel,24)
for i in range(6):
    ring(f'Outer_Bottom_Thread_{i+1}',(0,0,.025+i*.022),.058,.052,.004,steel,20)
    ring(f'Outer_Top_Thread_{i+1}',(0,0,.98+i*.022),.058,.052,.004,steel,20)
ring('Outer_Lower_Shoulder',(0,0,.32),.0575,.036,.22,steel,24)
ring('Outer_Upper_Shoulder',(0,0,.83),.0575,.036,.22,steel,24)

# Open cage leaves four real vertical windows through the outer sleeve midsection.
for i in range(4):
    a=math.pi*i/2; r=.048
    bar=cube(f'Outer_Port_Land_{i+1}',(r*math.cos(a),r*math.sin(a),.575),(.012,.012,.43),steel,.004)
    bar.rotation_euler[2]=a
    # Each narrow dark inset indicates the elongated circulation window between lands.
for i in range(4):
    a=math.pi/4+math.pi*i/2; r=.048
    port=cube(f'Port_Window_{i+1}',(r*math.cos(a),r*math.sin(a),.575),(.010,.004,.37),dark,.003)
    port.rotation_euler[2]=a

# Bronze sleeve is visible through the open ports and can translate on its own centered pivot.
ring('Sleeve_Bronze_Tube',(0,0,.575),.038,.0358,.49,bronze,24)
ring('Sleeve_Lower_Shoulder',(0,0,.325),.042,.0358,.035,bronze,24)
ring('Sleeve_Upper_Shoulder',(0,0,.825),.042,.0358,.035,bronze,24)
for i,z in enumerate([.28,.34,.81,.87],1):
    ring(f'Seal_Ring_{i}',(0,0,z),.043,.035,.025,seal,24)

housing=group_parts('SSD_Outer_Housing',lambda n:n.startswith('Outer_'),(0,0,.575))
ports=group_parts('SSD_Flow_Ports',lambda n:n.startswith('Port_Window_'),(0,0,.575))
sleeve=group_parts('SSD_Sliding_Sleeve',lambda n:n.startswith('Sleeve_'),(0,0,.575))
seals=group_parts('SSD_Seal_Rings',lambda n:n.startswith('Seal_Ring_'),(0,0,.575))
parent_preserve(ports,housing); parent_preserve(seals,housing)

export_asset('ssd',root,1.15,{'name':'Sliding Side Door Circulation Sleeve (representative)','category':'completion_downhole','interactiveParts':['SSD_Outer_Housing','SSD_Flow_Ports','SSD_Sliding_Sleeve','SSD_Seal_Rings'],'massKg':45,'odIn':4.5,'idIn':2.813,'maxDifferentialPressurePsi':7500,'maxTemperatureC':160,'yieldStrengthPsi':80000,'shiftingForceLbs':15000,'flowAreaSqIn':4.2,'confidence':'representative; sleeve travel, seal material and differential-pressure rating require OEM specification'})
