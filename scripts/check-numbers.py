import io,json,pathlib
from fontTools.ttLib import TTFont
import uharfbuzz as hb
root=pathlib.Path(__file__).resolve().parents[1]
c=json.loads((root/'src/catalog.json').read_text());results=[]
for f in c['fonts']:
 for face in f['faces']:
  t=TTFont(root/'public'/face['file']);t.flavor=None;b=io.BytesIO();t.save(b)
  samples=[]
  for weight in sorted(set([face['weights'][0],face['weights'][1],max(face['weights'][0],min(500,face['weights'][1]))])):
   h=hb.Font(hb.Face(b.getvalue()));h.set_variations({'wght':weight})
   widths=[]
   for digit in '0123456789':
    buf=hb.Buffer();buf.add_str(digit);buf.guess_segment_properties();hb.shape(h,buf,{'tnum':True});widths.append(sum(p.x_advance for p in buf.glyph_positions))
   samples.append({'weight':weight,'tnumWidths':widths,'equal':len(set(widths))==1})
  if face['tabular']:assert all(s['equal'] for s in samples),f['name']
  results.append({'font':f['name'],'file':face['file'],'advertisedTabular':face['tabular'],'shapedSamples':samples})
(root/'docs/numeric-shaping-evidence.json').write_text(json.dumps(results,indent=2))
print(f"Verified tabular claims by shaping digits at actual weight bounds and 500 across {len(results)} font faces.")
