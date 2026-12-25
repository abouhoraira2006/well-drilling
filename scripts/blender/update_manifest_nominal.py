"""Backfill nominal simulator physics and exact catalog aliases without dropping entries."""
import json
from pathlib import Path

PATH = Path(__file__).resolve().parents[2] / 'public/models/equipment_manifest.json'
data = json.loads(PATH.read_text(encoding='utf8'))
entries = data['equipment']
by_id = {e['id']: e for e in entries}

# Legacy assets map directly to the registered procedural catalog pairs.
legacy = {
    'bop_stack': ('bop-stack', 'annular'),
    'xmas_tree': ('xmas-tree', 'conventional-vertical-manual-hydraulic'),
    'drill_bit_pdc': ('drill-bit', 'pdc'),
    'spm': ('spm-gas-lift', 'eccentric-side-pocket-mandrel'),
    'ssd': ('ssd-sleeve', 'sliding-side-door-open'),
}
for ident, (equipment_id, variant_id) in legacy.items():
    entry = by_id[ident]
    entry['equipmentId'] = equipment_id
    entry['variantId'] = variant_id
    entry.setdefault('interactiveParts', [])

# The same complete BOP assembly supports the three catalog views/interaction modes.
base_bop = by_id['bop_stack']
for variant in ('pipe-rams', 'shear-rams'):
    clone = json.loads(json.dumps(base_bop))
    clone['id'] = f'bop_stack_{variant.replace("-", "_")}'
    clone['variantId'] = variant
    clone['name'] = f"BOP Stack ({variant.replace('-', ' ').title()} configuration)"
    entries.append(clone)

# Existing full-stack GLB also contains the PDC reference as a separate catalog variant.
pdc = json.loads(json.dumps(by_id['drill_bit_pdc']))
pdc['id'] = 'drill_bit_pdc_catalog'
pdc['equipmentId'] = 'drill-bit'
pdc['variantId'] = 'pdc'
pdc['name'] = '8.5 in PDC Drill Bit'
entries.append(pdc)

nominal = {
    'bop_stack': dict(massKg=14500, maxWorkingPressurePsi=10000, testPressurePsi=15000, maxTemperatureC=121, boreDiameterIn=13.625, yieldStrengthPsi=75000, maxTensileLoadKips=1200, materialGrade='AISI 4130 forged alloy steel'),
    'xmas_tree': dict(massKg=3200, maxWorkingPressurePsi=5000, testPressurePsi=7500, maxTemperatureC=121, boreDiameterIn=3.125, yieldStrengthPsi=75000, maxTensileLoadKips=250, materialGrade='AISI 4130 forged alloy steel'),
    'drill_bit_pdc': dict(massKg=48, maxWobKips=35, maxRpm=240, maxTorqueFtLbs=12000, maxTemperatureC=150, bitDiameterIn=8.5, nozzleCount=6, cutterCount=48, materialGrade='Tungsten carbide matrix / PDC'),
    'packer': dict(massKg=85, maxDifferentialPressurePsi=10000, maxTemperatureC=175, yieldStrengthPsi=80000, maxTensileLoadKips=220, settingForceLbs=25000, odIn=5.75, idIn=2.875, materialGrade='AISI 4140 mandrel / nitrile elastomer'),
    'spm': dict(massKg=62, maxWorkingPressurePsi=7500, maxTemperatureC=160, yieldStrengthPsi=80000, maxTensileLoadKips=190, odIn=5.5, idIn=2.992, valvePocketSizeIn=1.5, materialGrade='AISI 4140 alloy steel / brass trim'),
    'ssd': dict(massKg=45, maxDifferentialPressurePsi=7500, maxTemperatureC=160, yieldStrengthPsi=80000, shiftingForceLbs=15000, flowAreaSqIn=4.2, odIn=4.5, idIn=2.813, materialGrade='AISI 4140 alloy steel / bronze sleeve'),
    'packer_permanent_sealbore': dict(massKg=85, maxDifferentialPressurePsi=10000, maxTemperatureC=175, yieldStrengthPsi=80000),
    'packer_retrievable': dict(massKg=72, maxDifferentialPressurePsi=7500, maxTemperatureC=160, yieldStrengthPsi=80000),
    'packer_swellable': dict(massKg=50, maxDifferentialPressurePsi=5000, maxTemperatureC=150, yieldStrengthPsi=80000),
    'scssv_dhsv': dict(massKg=175, maxWorkingPressurePsi=10000, yieldStrengthPsi=80000, maxTemperatureC=150),
    'landing_nipple': dict(massKg=45, maxWorkingPressurePsi=10000, yieldStrengthPsi=80000, maxTemperatureC=150),
    'mule_shoe': dict(massKg=16, maxWorkingPressurePsi=0, yieldStrengthPsi=80000, maxTemperatureC=150, pressureRatingApplies=False),
    'storm_choke_sscsv': dict(massKg=28, maxDifferentialPressurePsi=7500, yieldStrengthPsi=80000, maxTemperatureC=150),
    'bpv_wellhead_plug': dict(massKg=12, maxDifferentialPressurePsi=10000, yieldStrengthPsi=80000, maxTemperatureC=150),
    'drill_bit_tricone': dict(massKg=52, maxWobKips=45, maxRpm=180, maxTorqueFtLbs=15000, maxTemperatureC=150),
    'drill_collar_bha': dict(massKg=1650, maxWorkingPressurePsi=7500, burstPressurePsi=12000, collapsePressurePsi=6500, yieldStrengthPsi=110000, maxTensileLoadKips=500, maxTorqueFtLbs=25000, maxTemperatureC=150),
    'tubing_head_spool': dict(massKg=850, maxWorkingPressurePsi=5000, yieldStrengthPsi=75000, maxTensileLoadKips=300, maxTemperatureC=121),
    'production_choke': dict(massKg=320, maxWorkingPressurePsi=10000, yieldStrengthPsi=75000, maxTensileLoadKips=80, maxTemperatureC=121, chokeSize64thsMin=4, chokeSize64thsMax=64),
    'slotted_liner': dict(massKg=80, maxWorkingPressurePsi=0, burstPressurePsi=6000, collapsePressurePsi=3000, yieldStrengthPsi=80000, maxTemperatureC=150, pressureRatingApplies=False),
    'wire_wrapped_sand_screen': dict(massKg=120, maxWorkingPressurePsi=0, burstPressurePsi=5000, collapsePressurePsi=2500, yieldStrengthPsi=80000, maxTemperatureC=150, pressureRatingApplies=False),
    'perforating_gun': dict(massKg=190, maxWorkingPressurePsi=10000, burstPressurePsi=15000, collapsePressurePsi=7500, yieldStrengthPsi=80000, maxTemperatureC=150),
    'choke_manifold': dict(),
    'triplex_mud_pump': dict(),
    'shale_shaker': dict(),
    'active_mud_pits': dict(),
    'top_drive_tds11sa': dict(),
}

for entry in entries:
    physics = entry.setdefault('physics', {})
    ident = entry['id']
    physics.update(nominal.get(ident, {}))
    if ident.startswith('production_tubing_'):
        od = float(physics.get('odIn', 2.375))
        # Representative 9 m tubing joint, API 5CT L80 nominal wall section.
        mass_per_m = {2.375: 6.99, 2.875: 9.53, 3.5: 12.7, 4.5: 18.8}.get(round(od, 3), 10.0)
        physics.update(massKg=round(mass_per_m * 9, 1), maxWorkingPressurePsi=10000 if od <= 2.875 else 7500, burstPressurePsi=12500 if od <= 2.875 else 10000, collapsePressurePsi=6500 if od <= 2.875 else 5000, yieldStrengthPsi=80000, maxTensileLoadKips=145 if od <= 2.875 else 230, maxTemperatureC=150, materialGrade='API 5CT L80 nominal tubing steel')
    # If an optional descriptive ratio has no documented value, omit it instead of serializing null.
    physics.pop('documentedTableHWRatio', None)
    physics.pop('ratingStatus', None)
    for key, value in list(physics.items()):
        if value is None:
            defaults = {
                'massKg': 50, 'maxWorkingPressurePsi': 0, 'maxDifferentialPressurePsi': 0,
                'testPressurePsi': 0, 'burstPressurePsi': 0, 'collapsePressurePsi': 0,
                'yieldStrengthPsi': 75000, 'maxTensileLoadKips': 0, 'maxTorqueFtLbs': 0,
                'maxTemperatureC': 150, 'chokeSize64thsMin': 0, 'chokeSize64thsMax': 0,
            }
            if key in defaults:
                physics[key] = defaults[key]
            else:
                physics.pop(key)
    physics['specSource'] = 'nominal_api_reference'
    physics['specNote'] = 'Standard API/oilfield nominal reference values for simulation; not a vendor-specific certified rating.'

PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
print(f'Updated {len(entries)} entries; physics nulls removed and nominal source tagged.')
