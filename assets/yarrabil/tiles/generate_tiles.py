#!/usr/bin/env python3
"""Render the original Yarrabil terrain pack; Python stdlib + Inkscape."""
from pathlib import Path
import json, math, random, subprocess

W = 128
OUT = Path(__file__).resolve().parent
REGISTRY = []

def n(value):
    return f"{value:.2f}".rstrip('0').rstrip('.')

def ellipse(x,y,rx,ry,c,a=1):
    return f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(rx)}" ry="{n(ry)}" fill="{c}" opacity="{n(a)}"/>'

def path(d,c,w=None,a=1):
    paint = f'fill="{c}"' if w is None else f'fill="none" stroke="{c}" stroke-width="{n(w)}" stroke-linecap="round" stroke-linejoin="round"'
    return f'<path d="{d}" {paint} opacity="{n(a)}"/>'

def group(body,x,y,rotation=0,scale=1):
    return f'<g transform="translate({n(x)} {n(y)}) rotate({n(rotation)}) scale({n(scale)})">{body}</g>'

def torus(body,x,y,rotation=0,scale=1,pad=10):
    # Duplicate all marks that intersect an edge into its opposite side.
    xs=[x]+([x+W] if x<pad else [])+([x-W] if x>W-pad else [])
    ys=[y]+([y+W] if y<pad else [])+([y-W] if y>W-pad else [])
    return ''.join(group(body,X,Y,rotation,scale) for X in xs for Y in ys)

def base(c):
    return f'<path fill="{c}" d="M0 0h128v128H0z"/>'

def patches(rng,palette,count=38):
    out=[]
    for i in range(count):
        x,y=rng.uniform(0,W),rng.uniform(0,W)
        rx,ry=rng.uniform(4,13),rng.uniform(2.4,7)
        out.append(torus(ellipse(0,0,rx,ry,rng.choice(palette),rng.uniform(.10,.30)),x,y,rng.uniform(-35,35),pad=15))
    return ''.join(out)

def grid(rng,step=14,jitter=4):
    # Even spacing avoids unreadable clumps while keeping the shapes hand-drawn.
    cells=max(1,round(W/step)); spacing=W/cells
    ox,oy=rng.uniform(0,spacing),rng.uniform(0,spacing)
    for iy in range(cells):
        for ix in range(cells):
            yield ((ix*spacing+ox+rng.uniform(-jitter,jitter))%W,(iy*spacing+oy+rng.uniform(-jitter,jitter))%W)

def grass(mode):
    sets={
        'grass':('#789d66',['#89a972','#6b915e','#587d52'],['#547e4e','#73955d','#9cbd81'],.91),
        'worn-grass':('#8e9b66',['#9e9f67','#777e50','#758d5d','#c4ad7c'],['#65784b','#7e8e57','#bcc389'],.59),
        'dry-grass':('#b0a169',['#c8b784','#9c8e5c','#a58e60'],['#94844d','#9e8854','#d0ba81'],.69),
    }
    bg,spots,tones,density=sets[mode]
    rng=random.Random({'grass':118,'worn-grass':292,'dry-grass':346}[mode])
    body=[base(bg),patches(rng,spots,45)]
    if mode=='worn-grass':
        for x,y in grid(rng,27,8):
            if rng.random()<.58:
                worn=path('M-9 1Q-7 -3-1-3 4-5 10-2 12 2 5 2-2 4-7 3Z','#b7a174',a=.53)
                body.append(torus(worn,x,y,rng.uniform(-32,32),rng.uniform(.72,1.33),15))
    for x,y in grid(rng,11,4):
        if rng.random()>density:continue
        scale=rng.uniform(.78,1.24)
        dark,mid,light=tones
        motif=(path('M-2.7 1.1q-.7-2.1-1.5-3.4 M-.2 .7q.3-3.2-.9-4.8 M1.5 .9q.9-2.7 2.1-3.8',dark,.85,.72)
               +path('M-.4 .8q.7-1.3 2.1-1.9 M-3 .5q-.8-.8-1.45-1.05',light,.77,.65)
               +ellipse(.6,1.46,2.35,.50,mid,.58))
        if mode=='dry-grass':
            motif=(path('M-.8 1.7q.7-3.1-.5-5.6 M.6 1.8q.5-1.8 2-3.5',dark,.88,.77)
                 +path('M-.45-.1q-1.4-1.45-2.3-1.58 M1.55 .25q.8-2.45 2.2-2.88',light,.89,.85)
                 +ellipse(-2.65,1.51,.71,.40,'#917a56',.5))
        body.append(torus(motif,x,y,rng.uniform(-19,22),scale,8))
    return ''.join(body)

def soil(moist):
    rng=random.Random(92 if moist else 680)
    if moist:
        bg='#6d523d'; spots=['#5b4534','#816248','#917352']; accents=['#987752','#554332','#7a5d44','#a08661']
    else:
        bg='#a5724d'; spots=['#8f6346','#bd905f','#98704e']; accents=['#c59668','#84583c','#bd8a60','#d2a578']
    out=[base(bg),patches(rng,spots,57)]
    for x,y in grid(rng,9,4):
        if rng.random()<.12:continue
        c=rng.choice(accents); c2=accents[1]
        mark=path('M-2.7 .6q.6-1.5 1.85-1.65.72-.57 2.1 .28 1.18 .23 1.45 1.1-.27.85-2.2.8-1.52.47-3.2-.53Z',c,a=.61)+ellipse(1.88,1.55,1.16,.40,c2,.41)
        if rng.random()>.56:
            mark+=ellipse(-2.3,-2.15,.61,.37,accents[-1],.59)
        out.append(torus(mark,x,y,rng.uniform(-45,45),rng.uniform(.65,1.28),7))
    return ''.join(out)

def mulch():
    rng=random.Random(598)
    tones=['#8b5b39','#927045','#9d7143','#775338','#b28554','#826143','#c1975e']
    out=[base('#6c4e36'),patches(rng,tones[:4],49)]
    for x,y in grid(rng,8,4):
        c=rng.choice(tones)
        mark=path('M-4 .2Q-3.2-.8-2.2-1.0L2.4-1.35 4.25-.1 2.95 1.15Q.3 1.8-2.4 1.15Z','#533d2c',a=.66)
        mark+=path('M-3.87-.26Q-3.1-1.45-1.7-1.25L2.32-1.51 4-.28 2.45.65Q-.38 1.50-2.65.70Z',c,a=.96)
        if rng.random()>.27:
            mark+=path('M-2.25-.21Q-.42-.51 1.85-.45','#e5bf7f',.43,.41)
        if rng.random()>.86:
            mark=path('M-2.70 .05Q-1.3-2.8 2.60-1.25Q2.1 1.5-1 1.3Z','#b19c60',a=.71)+path('M-2.6 .33l3.17-.82','#ddd39b',.52,.53)
        out.append(torus(mark,x,y,rng.uniform(-90,90),rng.uniform(.72,1.51),9))
    return ''.join(out)

def gravel():
    rng=random.Random(709)
    tones=['#bcac92','#c8b99f','#d3c4ae','#afa38c','#9b8c76','#e0d1b7']
    out=[base('#aaa087'),patches(rng,tones[:4],42)]
    for x,y in grid(rng,8,4):
        c=rng.choice(tones)
        mark=(path('M-2.8 1.0q-.4-1.6 1.25-2.4 1.18-.73 2.94-.43 1.4.40 1.5 1.6.44 1.15-1.25 2-2.52.45-4.44-.57Z','#8a7e69',a=.80)
           +path('M-2.8 .38q-.2-1.45 1.5-2.08 1.6-.68 3.13.20.97.73.55 1.55-.40 1.23-2.16 1.17-2.15.35-3.02-.84Z',c,a=.94)
           +path('M-1.89-.84q.7-.40 1.63-.55','#e9ddc6',.51,.64))
        out.append(torus(mark,x,y,rng.uniform(-85,85),rng.uniform(.61,1.40),6))
    return ''.join(out)

def water():
    rng=random.Random(810)
    out=[base('#529daf'),patches(rng,['#62aebc','#4c93a7','#70bbc3','#478b9e'],40)]
    for x,y in grid(rng,20,7):
        length=rng.uniform(.64,1.13)
        mark=(path('M-5.5.3q2.7-1.06 5.4-.66t5.05-.21','#81c2cb',.84,.81)
              +path('M-3.55 2.43q2.45-.51 4.88-.24','#468e9f',.65,.60))
        if rng.random()<.38:
            mark+=path('M-2 -2.65q1.65-.13 2.60-.43','#a9d5d5',.63,.61)
        out.append(torus(mark,x,y,rng.uniform(-8,7),length,9))
    return ''.join(out)

def shore():
    # Water north, transparent terrain south; east/west boundaries meet at y=62. 
    # Cubic tangents at x=0 and x=128 both horizontal for repeatable stacking.
    edge='M0 62C15 62 20 57 35 57S61 65 76 65 98 59 111 59Q119 62 128 62'
    cover=edge+'V0H0Z'
    content='<defs><clipPath id="north-water">'+path(cover,'#fff')+'</clipPath></defs>'
    shore_colours=path(edge,'#8e704e',15.5,.97)+path(edge,'#b79867',12,.96)+path(edge,'#75b6b7',6,.98)
    return content+shore_colours+'<g clip-path="url(#north-water)">'+water()+'</g>'+path(edge,'#a0cfc8',1.37,.86)

def swale(wet):
    # Just the trench and berm: transparent beyond the organic edges. Rotate to connect N/S.
    edge='M0 64C15 64 31 61 47 61S78 66 94 66 113 64 128 64'
    berm='M0 84C15 84 31 81 47 81S78 86 94 86 113 84 128 84'
    out=(path(berm,'#896340',17,.97)+path(berm,'#bc925b',12,.98)+path(berm,'#d2ac72',2.3,.82)
         +path(edge,'#bd915f',37,.98)+path(edge,'#835b3d',32,.99)+path(edge,'#695143',25,.97))
    if wet:
        out+=path(edge,'#3c7c8a',21,.98)+path(edge,'#529dad',16,.99)+path(edge,'#75b8bc',1.35,.94)
    rng=random.Random(99)
    for i in range(19):
        x,y=rng.uniform(0,128),rng.uniform(76,91)
        color=rng.choice(['#aa895a','#dfbc80','#9d724c'])
        out+=torus(ellipse(0,0,1.16,.57,color,.83),x,y,rng.uniform(-45,45),rng.uniform(.70,1.29),3)
    return out

def export(id,title,body,role='base',neighbours=None):
    xml=(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}" viewBox="0 0 {W} {W}" role="img">'
         f'<title>{title}</title>{body}</svg>\n')
    (OUT/f'{id}.svg').write_text(xml)
    subprocess.run(['inkscape',str(OUT/f'{id}.svg'),f'--export-filename={OUT/f"{id}.png"}'],capture_output=True,check=True)
    REGISTRY.append({'id':id,'label':title,'role':role,'dimensions':[W,W],'repeat':'xy' if role=='base' else 'east-west',
       'alpha':role!='base','layer':0 if role=='base' else 10,'svg':f'{id}.svg','png':f'{id}.png',
       **({'edge_semantics':neighbours} if neighbours else {})})

if __name__=='__main__':
    for id,label in [('grass','Healthy grass'),('worn-grass','Worn grass'),('dry-grass','Dry grass')]:export(id,label,grass(id))
    for m,label in [(False,'Bare soil'),(True,'Moist soil')]:export('moist-soil' if m else 'bare-soil',label,soil(m))
    export('leaf-mulch','Mulch and leaf litter',mulch())
    export('gravel-path','Gravel path',gravel())
    export('pond-water','Pond water',water())
    export('shoreline-north','Shoreline with water north',shore(),'overlay',{'north':'pond-water','south':'underlying terrain','west':'shoreline-north','east':'shoreline-north','rotation':90})
    for m,label in [(False,'Dry contour swale'),(True,'Water-filled contour swale')]:
        id='swale-wet-ew' if m else 'swale-dry-ew'
        export(id,label,swale(m),'overlay',{'north':'underlying sloped terrain','south':'underlying berm terrain','west':id,'east':id,'rotation':90})
    (OUT/'registry.json').write_text(json.dumps({'version':1,'tile_size':W,'assets':REGISTRY},indent=2)+'\n')
