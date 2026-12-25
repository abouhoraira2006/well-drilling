"""Build a representative double-ram API 16A-style BOP stack."""
import os, sys, math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from common import *

clear_scene()
red=mat('Safety red forged steel',(.48,.025,.018),.42,.3)
steel=mat('Brushed machined steel',(.35,.39,.42),.8,.25)
gun=mat('Dark gunmetal bore and piston',(.035,.045,.052),.68,.3)
brass=mat('Hydraulic port brass',(.52,.32,.09),.7,.28)
root=root_obj('BOP_Stack_Root')

# Bottom connector and lower pipe-ram body meet face-to-face.
cyl('BOP_Base_Flange',(0,0,.12),.58,.22,steel,vertices=32); bolt_circle('Base_Stud',(0,0,.12),.49,16,.034,.27,steel)
cyl('Base_Hub',(0,0,.30),.39,.14,red); cyl('Base_Bore',(0,0,.30),.22,.15,gun)
cyl('BOP_Ram_Lower_Body',(0,0,.65),.50,.58,red,vertices=32); cyl('Lower_Ram_Bore',(0,0,.65),.245,.59,gun,vertices=32)
for side,sgn in [('L',-1),('R',1)]:
    cube(f'Lower_Bonnet_{side}',(sgn*.54,0,.65),(.43,.78,.58),red,.07)
    cyl(f'Lower_Bonnet_Cover_{side}',(sgn*.77,0,.65),.29,.10,steel,'X',24)
    bolt_circle(f'Lower_Bonnet_Bolt_{side}',(sgn*.83,0,.65),.23,8,.024,.08,steel,'X')
    cyl(f'BOP_Ram_Lower_Actuator_{side}',(sgn*1.10,0,.65),.19,.46,steel,'X',32)
    cyl(f'Lower_Piston_Rod_{side}',(sgn*1.39,0,.65),.09,.13,gun,'X',24)
    cyl(f'Lower_Hydraulic_Port_{side}',(sgn*1.03,0,.91),.04,.16,brass,vertices=12)

# Central drilling spool bridges both ram cavity faces with bolted API-style ends.
cyl('Spool_Core',(0,0,1.20),.39,.38,red,vertices=32); cyl('Spool_Bore',(0,0,1.20),.235,.40,gun,vertices=32)
cyl('Spool_Lower_API_Flange',(0,0,1.01),.51,.14,steel,vertices=32); bolt_circle('Spool_Lower_Stud',(0,0,1.01),.43,12,.025,.13,steel)
cyl('Spool_Upper_API_Flange',(0,0,1.39),.51,.14,steel,vertices=32); bolt_circle('Spool_Upper_Stud',(0,0,1.39),.43,12,.025,.13,steel)
group_parts('BOP_Drilling_Spool',lambda n:n.startswith('Spool_'),(0,0,1.20))
for name,sgn in [('Choke',1),('Kill',-1)]:
    cyl(f'BOP_{name}_Neck',(sgn*.44,0,1.20),.17,.24,red,'X',24)
    cyl(f'BOP_{name}_Outlet',(sgn*.62,0,1.20),.235,.16,steel,'X',24)
    bolt_circle(f'{name}_Outlet_Stud',(sgn*.70,0,1.20),.19,8,.02,.09,steel,'X')
    cube(f'{name}_Gate_Body',(sgn*.47,0,1.47),(.23,.23,.27),red,.035)
    cyl(f'{name}_Gate_Bonnet',(sgn*.47,0,1.65),.09,.12,steel)
    cyl(f'{name}_Gate_Stem',(sgn*.47,0,1.75),.028,.10,gun)
    four_spoke_wheel(f'{name}_Gate_Handwheel',(sgn*.47,-.10,1.84),.10,brass,'Y',.012)

cyl('BOP_Ram_Upper_Body',(0,0,1.71),.50,.56,red,vertices=32); cyl('Upper_Ram_Bore',(0,0,1.71),.245,.57,gun,vertices=32)
for side,sgn in [('L',-1),('R',1)]:
    cube(f'Upper_Bonnet_{side}',(sgn*.54,0,1.71),(.43,.78,.58),red,.07)
    cyl(f'Upper_Bonnet_Cover_{side}',(sgn*.77,0,1.71),.29,.10,steel,'X',24)
    bolt_circle(f'Upper_Bonnet_Bolt_{side}',(sgn*.83,0,1.71),.23,8,.024,.08,steel,'X')
    cyl(f'BOP_Ram_Upper_Actuator_{side}',(sgn*1.10,0,1.71),.19,.46,steel,'X',32)
    cyl(f'Upper_Piston_Rod_{side}',(sgn*1.39,0,1.71),.09,.13,gun,'X',24)
    cyl(f'Upper_Hydraulic_Port_{side}',(sgn*1.03,0,1.97),.04,.16,brass,vertices=12)

cyl('Annular_Adapter_Flange',(0,0,2.02),.48,.14,steel,vertices=32); bolt_circle('Annular_Adapter_Stud',(0,0,2.02),.40,12,.023,.12,steel)
cyl('BOP_Annular_Body',(0,0,2.38),.52,.58,red,vertices=32); cyl('Annular_Body_Bore',(0,0,2.38),.23,.59,gun,vertices=32)
cyl('Annular_Top_Cap',(0,0,2.70),.50,.12,steel,vertices=32); ring('Annular_Cap_Bore_Rim',(0,0,2.765),.50,.19,.06,steel,32)
cyl('BOP_Annular_Bore_Opening',(0,0,2.765),.185,.015,gun); bolt_circle('Annular_Cap_Stud',(0,0,2.70),.42,16,.024,.10,steel)
for x in [-.37,.37]:
    torus('Annular_Lifting_Lug',(x,0,2.83),.095,.03,steel,'Y'); cube('Lifting_Lug_Foot',(x,0,2.76),(.17,.15,.11),steel,.02)

export_asset('bop_stack',root,2.93,{'name':'BOP Stack (10K API 16A style, representative)','category':'well_control','interactiveParts':['BOP_Drilling_Spool','BOP_Ram_Lower_Body','BOP_Ram_Lower_Actuator_L','BOP_Ram_Lower_Actuator_R','BOP_Ram_Upper_Body','BOP_Ram_Upper_Actuator_L','BOP_Ram_Upper_Actuator_R','BOP_Choke_Outlet','BOP_Kill_Outlet','BOP_Annular_Body'],'massKg':14500,'maxWorkingPressurePsi':10000,'testPressurePsi':15000,'maxTemperatureC':121,'boreDiameterIn':13.625,'materialGrade':'Representative forged alloy steel; grade to project specification','yieldStrengthPsi':75000,'maxTensileLoadKips':1200,'operatingLimits':{'ramClosingTimeSec':30,'annularClosingPressurePsi':1500},'confidence':'representative; dimensions and ratings require OEM drawing and API qualification'})
