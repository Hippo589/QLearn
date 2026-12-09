from pathlib import Path
import json, math, struct
OUT=Path(__file__).resolve().parent
CREAM='#eee0bb'; BROWN='#a5724d'; WING='#c28b64'; DARK='#343747'; OCHRE='#dfa64e'; COMB='#b85d4e'; GREEN='#66816a'; WHITE='#fbf2d4'; BLUE='#a8b9b6'
def part(x,y,z,a,b,c,colour,n=7): return (x,y,z,a,b,c,colour,n)
ANIMALS={
'hen':[part(0,.178,-.025,.105,.098,.145,BROWN),part(-.088,.19,-.03,.041,.057,.105,WING),part(.088,.19,-.03,.041,.057,.105,WING),part(0,.275,.093,.052,.073,.048,CREAM),part(0,.317,.13,.056,.049,.056,CREAM),part(0,.376,.13,.022,.028,.034,COMB,6),part(0,.312,.185,.025,.017,.039,OCHRE,5),part(0,.236,-.153,.054,.068,.078,DARK),part(-.041,.06,-.012,.01,.049,.011,OCHRE,5),part(.041,.06,-.012,.01,.049,.011,OCHRE,5),part(-.041,.015,.006,.025,.015,.046,OCHRE,5),part(.041,.015,.006,.025,.015,.046,OCHRE,5),part(-.049,.325,.147,.009,.009,.009,DARK,5),part(.049,.325,.147,.009,.009,.009,DARK,5)],
'duck':[part(0,.149,-.033,.12,.092,.158,CREAM),part(-.095,.165,-.04,.037,.046,.107,'#b9ac90'),part(.095,.165,-.04,.037,.046,.107,'#b9ac90'),part(0,.237,.078,.047,.081,.055,WHITE),part(0,.292,.119,.052,.055,.053,GREEN),part(0,.271,.177,.041,.017,.055,OCHRE,6),part(0,.178,-.168,.05,.037,.062,GREEN),part(-.05,.046,.027,.012,.035,.012,OCHRE,6),part(.05,.046,.027,.012,.035,.012,OCHRE,6),part(-.05,.012,.04,.038,.012,.049,OCHRE,6),part(.05,.012,.04,.038,.012,.049,OCHRE,6),part(-.047,.303,.139,.009,.009,.009,DARK,5),part(.047,.303,.139,.009,.009,.009,DARK,5)],
'bee':[part(0,.036,-.03,.033,.036,.057,OCHRE,8),part(0,.037,-.034,.034,.037,.010,DARK,8),part(0,.036,-.068,.025,.027,.007,DARK,8),part(0,.039,.022,.028,.029,.032,DARK,8),part(0,.045,.049,.022,.022,.024,DARK,8),part(-.042,.059,.005,.049,.009,.033,BLUE,6),part(.042,.059,.005,.049,.009,.033,BLUE,6),part(-.011,.058,.067,.004,.011,.011,OCHRE,5),part(.011,.058,.067,.004,.011,.011,OCHRE,5)]}
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def minus(a,b):return tuple(x-y for x,y in zip(a,b))
def linear(hexcolour):
 vals=[int(hexcolour[i:i+2],16)/255 for i in (1,3,5)]
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals)
def glb(path,parts):
 positions=[];normals=[];colours=[]
 def face(a,b,c,centre,colour):
  n=cross(minus(b,a),minus(c,a));size=math.sqrt(sum(v*v for v in n))
  if size<1e-9:return
  if sum(n[i]*(a[i]+b[i]+c[i]-3*centre[i]) for i in range(3))<0:b,c=c,b;n=tuple(-v for v in n)
  shade=linear(colour)
  positions.extend((a,b,c));normals.extend((tuple(v/size for v in n),)*3);colours.extend((shade,)*3)
 for x,y,z,a,b,c,colour,n in parts:
  centre=x,y,z
  rings=[]
  for lat in (-math.pi/4,0,math.pi/4):
   rings.append([(x+a*math.cos(lat)*math.sin(2*math.pi*i/n),y+b*math.sin(lat),z+c*math.cos(lat)*math.cos(2*math.pi*i/n)) for i in range(n)])
  for i in range(n):
   j=(i+1)%n
   face((x,y-b,z),rings[0][i],rings[0][j],centre,colour)
   face((x,y+b,z),rings[-1][j],rings[-1][i],centre,colour)
   for k in (0,1):
    face(rings[k][i],rings[k+1][i],rings[k][j],centre,colour)
    face(rings[k+1][i],rings[k+1][j],rings[k][j],centre,colour)
 binary=bytearray();views=[];acc=[]
 for i,array in enumerate((positions,normals,colours)):
  offset=len(binary)
  if i<2:
   raw=struct.pack('<'+'f'*(len(array)*3),*(v for row in array for v in row))
  else:
   raw=bytes(round(v*255) for row in array for v in (*row,1))
  binary.extend(raw);views.append({'buffer':0,'byteOffset':offset,'byteLength':len(raw),'target':34962})
  entry={'bufferView':i,'componentType':5126 if i<2 else 5121,'count':len(array),'type':'VEC3' if i<2 else 'VEC4'}
  if i==2:entry['normalized']=True
  if i==0:
   entry['min']=[min(p[k] for p in array) for k in range(3)];entry['max']=[max(p[k] for p in array) for k in range(3)]
  acc.append(entry)
 d={'asset':{'version':'2.0','generator':'Yarrabil low-poly animal kit'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':path.stem,'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'material':0}]}],'materials':[{'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'roughnessFactor':.87,'metallicFactor':0}}],'buffers':[{'byteLength':len(binary)}],'bufferViews':views,'accessors':acc}
 js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
 out=struct.pack('<4sII',b'glTF',2,28+len(js)+len(binary))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(binary),b'BIN\0')+binary
 path.write_bytes(out)
 return {'triangles':len(positions)//3,'min':[round(v,4) for v in acc[0]['min']],'max':[round(v,4) for v in acc[0]['max']],'bytes':len(out)}
# Transparent top-down projections share the GLB proportions and palette.
def svg(path,parts,scale):
 shapes=[]
 for x,y,z,a,b,c,colour,n in sorted(parts,key=lambda p:p[1]):
  pts=[]
  for i in range(n):
   th=2*math.pi*i/n
   pts.append(f'{64+scale*(x+a*math.sin(th)):.2f},{64-scale*(z+c*math.cos(th)):.2f}')
  shapes.append('<polygon fill="'+colour+'" points="'+' '.join(pts)+'"/>')
  if a*scale>9 and b>.03:
   shapes.append(f'<path fill="#fff" opacity=".13" d="M{64+x*scale:.2f},{64-(z+c)*scale:.2f} L{64+(x+a*.65)*scale:.2f},{64-z*scale:.2f} L{64+x*scale:.2f},{64-(z+c*.35)*scale:.2f}Z"/>')
 path.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label="'+path.stem.title()+' top view">'+''.join(shapes)+'</svg>\n')
meta={'coordinateSystem':'Y up, +Z forward, ground pivot at origin; bee can be raised by scene animation','sprite':'128 × 128 transparent SVG; forward points to top','assets':{}}
for name,parts in ANIMALS.items():
 meta['assets'][name]=glb(OUT/(name+'.glb'),parts)
 svg(OUT/(name+'.svg'),parts,550 if name=='bee' else 244)
(OUT/'metadata.json').write_text(json.dumps(meta,indent=2)+'\n')
