#!/usr/bin/env python3
"""Generate transparent top-down SVG and Y-up low-poly GLB plant starters."""
import json, math, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parent
GREEN='#789d66'; DARK='#487257'; LIGHT='#95ae6e'
PUMPKIN='#e6a84e'; OCHRE='#c98539'; EARTH='#a5724d'
FLOWER='#eee4ae'
def vsub(a,b): return [a[i]-b[i] for i in range(3)]
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def shade(c,k):
    return '#'+''.join(f'{max(0,min(255,round(int(c[i:i+2],16)*k))):02x}' for i in (1,3,5))
def rgb(c):
    def linear(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return [linear(int(c[i:i+2],16)/255) for i in (1,3,5)]
class Mesh:
    def __init__(self): self.faces=[]
    def tri(self,a,b,c,colour):
        n=cross(vsub(b,a),vsub(c,a)); length=math.sqrt(sum(x*x for x in n))
        if length>1e-9:self.faces.append((a,b,c,colour,tuple(x/length for x in n)))
    def quad(self,a,b,c,d,colour): self.tri(a,b,c,colour);self.tri(a,c,d,colour)
    def ball(self,x,y,z,rx,ry,rz,c,sides=9,rings=4,rib=0,palette=None):
        top=(x,y+ry,z); bottom=(x,y-ry,z)
        rows=[]
        for r in range(1,rings):
            th=math.pi*r/rings
            rows.append([(x+rx*math.sin(th)*math.cos(2*math.pi*i/sides)*(1+rib*(i%2)), y+ry*math.cos(th), z+rz*math.sin(th)*math.sin(2*math.pi*i/sides)*(1+rib*(i%2))) for i in range(sides)])
        for i in range(sides):
            j=(i+1)%sides; tone=palette[i%len(palette)] if palette else shade(c,(1,.93,1.05,.97)[i%4])
            self.tri(top,rows[0][j],rows[0][i],tone)
            for r in range(len(rows)-1): self.quad(rows[r][i],rows[r][j],rows[r+1][j],rows[r+1][i],tone)
            self.tri(bottom,rows[-1][i],rows[-1][j],tone)
    def stalk(self,a,b,r0,r1,c,n=6):
        vec=vsub(b,a); size=math.sqrt(sum(x*x for x in vec)); w=[v/size for v in vec]
        ref=(1,0,0) if abs(w[0])<.9 else (0,0,1)
        sec=cross(w,ref); l=math.sqrt(sum(x*x for x in sec)); u=[x/l for x in sec]; v=cross(w,u)
        def ring(p,r):return [tuple(p[d]+r*(math.cos(i*math.tau/n)*u[d]+math.sin(i*math.tau/n)*v[d]) for d in range(3)) for i in range(n)]
        A,B=ring(a,r0),ring(b,r1)
        for i in range(n):
            j=(i+1)%n
            self.quad(A[i],A[j],B[j],B[i],shade(c,(.91,1.03,.99)[i%3]))
            self.tri(a,A[j],A[i],c);self.tri(b,B[i],B[j],c)
    def leaf(self,x,y,z,angle,length,width,rise,c,scallop=0):
        d=(math.cos(angle),math.sin(angle)); p=(-d[1],d[0])
        def point(t,s,lift):return (x+length*d[0]*t+width*p[0]*s,y+rise*lift,z+length*d[1]*t+width*p[1]*s)
        base=point(0,0,0); tip=point(1,0,.9); rib=point(.57,0,1.12)
        if scallop:
            outline=[base,point(.25,.49,.43),point(.37,.30,.58),point(.57,.55,.67),point(.71,.27,.79),tip,point(.71,-.27,.79),point(.57,-.55,.67),point(.37,-.30,.58),point(.25,-.49,.43)]
        else:
            outline=[base,point(.31,.4,.48),point(.59,.5,.7),point(.83,.29,.83),tip,point(.83,-.29,.83),point(.59,-.5,.7),point(.31,-.4,.48)]
        for i,p0 in enumerate(outline):
            a,b,c0=rib,p0,outline[(i+1)%len(outline)]
            if cross(vsub(b,a),vsub(c0,a))[1]<0:b,c0=c0,b
            self.tri(a,b,c0,shade(c,1.08 if i<len(outline)/2 else .91))
def sprout():
    m=Mesh();m.stalk((0,0,0),(0,.16,0),.017,.012,DARK)
    m.leaf(0,.115,0,.62,.19,.105,.07,GREEN)
    m.leaf(0,.13,0,3.39,.16,.09,.055,LIGHT)
    m.leaf(0,.16,0,5.15,.095,.077,.042,GREEN,1)
    return m
def pumpkin(fruit):
    m=Mesh()
    for i in range(5):
        a=i*math.tau/5+.3
        x=math.cos(a)*(.29+i*.02);z=math.sin(a)*(.29+i*.02);y=.12+(i%3)*.043
        m.stalk((0,.015,0),(x,y,z),.019,.010,DARK)
        m.leaf(x,y,z,a+.18,.35+(i%2)*.06,.33,.105,(GREEN,DARK,LIGHT)[i%3],1)
    if fruit:
        for x,z,s in ((-.34,-.07,1),(.29,.23,.64)):
            r=.17*s
            m.ball(x,r,z,.23*s,r,.205*s,PUMPKIN,12,6,.14,[PUMPKIN,OCHRE,'#edb365'])
            m.stalk((x,r*1.89,z),(x-.041*s,r*2.28,z+.016*s),.038*s,.025*s,EARTH)
    return m
def lettuce():
    m=Mesh()
    for tier,(base,length,width,rise) in enumerate(((.013,.32,.25,.15),(.075,.23,.18,.22),(.16,.12,.12,.17))):
        for i in range(7-tier):
            m.leaf(0,base,0,6.283185*i/(7-tier)+tier*.5,length,width,rise,(DARK,GREEN,LIGHT)[tier],1)
    return m
def groundcover():
    m=Mesh()
    for i in range(10):
        ang=i*2.39996; r=.08+.033*i;x=r*math.cos(ang);z=r*math.sin(ang)
        for j in range(3):m.leaf(x,.014,z,ang+j*2.094,.12,.075,.07,(DARK,GREEN,LIGHT)[j])
        if i%3==0:
            y=.135+i*.005;m.stalk((x,0,z),(x+.01,y,z),.009,.006,DARK,5)
            for j in range(5):m.leaf(x+.01,y,z,j*math.tau/5,.052,.038,.008,FLOWER)
            m.ball(x+.01,y+.006,z,.021,.012,.021,PUMPKIN,7,3)
    return m
def tree():
    m=Mesh()
    m.stalk((0,0,0),(.055,1.76,.035),.155,.067,EARTH,7)
    for i in range(6):
        a=i*2.39996;r=(.56,.65,.64,.41,.75,.44)[i];x=r*math.cos(a);z=r*math.sin(a);y=(1.98,2.03,2.37,2.59,2.22,2.70)[i]
        m.stalk((.02,1.22+i*.077,0),(x,y-.28,z),.083,.035,EARTH,6)
        m.ball(x,y,z,.67,.61,.60,(GREEN,DARK,LIGHT)[i%3],8,4)
    for x,y,z in ((.52,1.70,.59),(-.65,1.76,.37),(.22,1.79,-.88),(-.32,2.07,.79),(.70,1.93,-.46),(.23,2.33,.93)):
        m.ball(x,y,z,.086,.082,.081,PUMPKIN,7,4)
    return m
def glb(mesh,path):
    flat=[];nor=[];cols=[]
    for a,b,c,t,n in mesh.faces:
        for p in (a,b,c):flat.extend(p);nor.extend(n);cols.extend(rgb(t))
    count=len(flat)//3; spans=[flat[i::3] for i in range(3)]
    data=b''.join(struct.pack('<%sf'%len(x),*x) for x in (flat,nor,cols)); block=len(flat)*4
    desc={'asset':{'version':'2.0','generator':'Yarrabil original procedural plants'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':path.stem}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'material':0}]}],'materials':[{'doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':1}}],'buffers':[{'byteLength':len(data)}],'bufferViews':[{'buffer':0,'byteOffset':i*block,'byteLength':block,'target':34962} for i in range(3)],'accessors':[dict(bufferView=i,componentType=5126,count=count,type='VEC3') for i in range(3)]}
    bounds_min=[round(min(x),6) for x in spans];bounds_max=[round(max(x),6) for x in spans]
    desc['accessors'][0].update(min=[min(x) for x in spans],max=[max(x) for x in spans])
    j=json.dumps(desc,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(data))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(data),0x004E4942)+data)
    return {'min':bounds_min,'max':bounds_max}
def svg(mesh,path,desc,panels=None):
    r=max(max(abs(p[0]),abs(p[2])) for a,b,c,_,_ in mesh.faces for p in (a,b,c))*1.16
    def xy(p): return (128+114*p[0]/r,128+114*p[2]/r)
    body=[]
    for a,b,c,col,n in sorted(mesh.faces,key=lambda f:sum(v[1] for v in f[:3])):
        if n[1]<.02: continue
        tone=shade(col,.91+.14*n[1]-.07*n[0]-.03*n[2])
        points=' '.join(','.join(f'{x:.2f}' for x in xy(p)) for p in (a,b,c))
        body.append(f'<polygon points="{points}" fill="{tone}" stroke="{tone}" stroke-width=".65" stroke-linejoin="round"/>')
    path.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" aria-label="{desc}" role="img"><title>{desc}</title>'+''.join(body)+'</svg>\n')
def main():
    items=[('pumpkin_sprout',sprout(),'Pumpkin sprout','sprout'),('pumpkin_leafy',pumpkin(False),'Leafy pumpkin vine','leafy'),('pumpkin_mature',pumpkin(True),'Mature pumpkin vine with fruit','mature'),('lettuce_mature',lettuce(),'Lettuce rosette','mature'),('flowering_groundcover',groundcover(),'Flowering groundcover','flowering'),('productive_tree',tree(),'Productive tree with golden fruit','fruiting')]
    manifest=[]
    for name,m,caption,stage in items:
        low=min(p[1] for face in m.faces for p in face[:3])
        if low!=0:
            def lift(v): return (v[0],v[1]-low,v[2])
            m.faces=[(lift(a),lift(b),lift(c),col,n) for a,b,c,col,n in m.faces]
        bounds=glb(m,ROOT/(name+'.glb'));svg(m,ROOT/(name+'.svg'),caption)
        manifest.append({'id':name,'label':caption,'stage':stage,'model':name+'.glb','sprite':name+'.svg','pivot':[0,0,0],'svgAnchor':[128,128],'bounds':bounds,'triangles':len(m.faces)})
    (ROOT/'manifest.json').write_text(json.dumps({'coordinateSystem':'+Y up, right handed, metres (project nominal)','placement':'ground-plane pivot at origin; sprites are centred and independently framed','notes':'Original procedural assets. Static meshes; swap growth stage by id. Vegetable fruit is illustrative. No bundled rig or animation.','assets':manifest},indent=2)+'\n')
if __name__=='__main__':main()

