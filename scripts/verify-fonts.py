import urllib.request, urllib.parse, pathlib, json, io, concurrent.futures, hashlib
from fontTools.ttLib import TTFont
ROOT=pathlib.Path(__file__).resolve().parents[1]
FAMILIES={'inter':'Inter','manrope':'Manrope','dmsans':'DM Sans','ibmplexsans':'IBM Plex Sans','sourcesans3':'Source Sans 3','publicsans':'Public Sans','worksans':'Work Sans','outfit':'Outfit','urbanist':'Urbanist','spacegrotesk':'Space Grotesk','sora':'Sora','plusjakartasans':'Plus Jakarta Sans','literata':'Literata','lora':'Lora','newsreader':'Newsreader','fraunces':'Fraunces','cormorantgaramond':'Cormorant Garamond','instrumentserif':'Instrument Serif','ibmplexmono':'IBM Plex Mono','jetbrainsmono':'JetBrains Mono','dmmono':'DM Mono','spacemono':'Space Mono'}
CHARS={'en':'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789','fr':'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸàâæçéèêëîïôœùûüÿ','es':'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÁÉÍÓÚÜÑáéíóúüñ¿¡'}
import subprocess
rev=subprocess.check_output(['git','ls-remote','https://github.com/google/fonts.git','refs/heads/main'],text=True).split()[0]
def get(url):
 return urllib.request.urlopen(url,timeout=60).read()

def family(item):
 slug,name=item
 base=f'https://raw.githubusercontent.com/google/fonts/{rev}/ofl/{slug}/'
 metadata=get(base+'METADATA.pb').decode()
 import re
 entries=re.findall(r'filename: "([^"]+\.ttf)"',metadata)
 entries=[x for x in entries if 'italic' not in x.lower()]
 # Static families ship normal and semibold/bold where present. Variable families keep full original glyph set and axes.
 files=[x for x in entries if '[' in x] or [x for x in entries if any(v in x for v in ['Regular','Medium','SemiBold','Bold'])]
 license=get(base+'OFL.txt');assert b'SIL OPEN FONT LICENSE' in license
 (ROOT/'public/licenses'/f'{slug}-OFL.txt').write_bytes(license)
 faces=[]
 for idx,filename in enumerate(files):
  raw=get(base+urllib.parse.quote(filename));font=TTFont(io.BytesIO(raw));cmap=font.getBestCmap()
  features=sorted({x.FeatureTag for x in font['GSUB'].table.FeatureList.FeatureRecord}) if 'GSUB' in font and font['GSUB'].table.FeatureList else []
  axes={a.axisTag:[a.minValue,a.maxValue] for a in font['fvar'].axes} if 'fvar' in font else {}
  weight=axes.get('wght',[font['OS/2'].usWeightClass]*2)
  digit_widths=[font['hmtx'].metrics[cmap[ord(c)]][0] for c in '0123456789']
  # WOFF2 is a packaging conversion only; no glyph or name modification, preserving reserved names.
  font.flavor='woff2';out=f'{slug}-{idx}.woff2';font.save(ROOT/'public/fonts'/out)
  tabular=('tnum' in features or len(set(digit_widths))==1)
  faces.append({'file':f'fonts/{out}','weights':weight,'features':features,'tabular':tabular,'equalDigits':len(set(digit_widths))==1,'languages':[k for k,v in CHARS.items() if all(ord(c) in cmap for c in v)],'rupee':0x20b9 in cmap,'minus':0x2212 in cmap,'upstreamTtfSha256':hashlib.sha256(raw).hexdigest(),'woff2Sha256':hashlib.sha256((ROOT/'public/fonts'/out).read_bytes()).hexdigest(),'upstreamFile':base+urllib.parse.quote(filename)})
 result={'id':slug,'name':name,'kind':'mono' if 'mono' in slug else 'serif' if slug in ['literata','lora','newsreader','fraunces','cormorantgaramond','instrumentserif'] else 'sans','faces':faces,'license':'OFL-1.1','source':f'https://github.com/google/fonts/tree/{rev}/ofl/{slug}','licenseUrl':f'https://github.com/google/fonts/blob/{rev}/ofl/{slug}/OFL.txt','licenseFile':f'licenses/{slug}-OFL.txt','languages':list(set.intersection(*[set(x['languages']) for x in faces])),'tabular':all(x['tabular'] for x in faces)}
 print(name,result['languages'],'tabular',result['tabular'],flush=True);return result
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool: fonts=list(pool.map(family,FAMILIES.items()))
(ROOT/'src/catalog.json').write_text(json.dumps({'verifiedAt':'2026-10-11','upstreamCommit':rev,'fonts':fonts},indent=2))
(ROOT/'docs/font-evidence.json').write_text(json.dumps({'method':'fontTools cmap coverage for declared language alphabets; GSUB feature tags; hmtx digit widths; original full glyph set retained in WOFF2 conversion','languageCharacters':CHARS,'upstreamCommit':rev,'fonts':fonts},indent=2))

(ROOT/'src/catalog.js').write_text('export default '+json.dumps({'verifiedAt':'2026-10-11','upstreamCommit':rev,'fonts':fonts})+';\n')
