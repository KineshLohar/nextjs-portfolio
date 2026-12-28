"""Builds the K27 companion and the Core as textured meshes.
python build.py glb OUTDIR | python build.py render OUT.png WIDTH SAMPLES [cart_|portal_|flow_|pdf_|lens_|arch_|plug_]"""
import bpy, math, sys, os
from mathutils import Vector
H=os.path.dirname(os.path.abspath(__file__)); T=H+'/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return [x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in c]+[1]
LIME=lin('d4ff3f'); EM=.22 if sys.argv[1]=='glb' else 1
def mat(n,col='141416',rough=.4,metal=0,colt=None,orm=None,nrm=None,emit=None,emt=None,es=0,trans=0,coat=0,ns=1):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); I=b.inputs
    I['Base Color'].default_value=lin(col); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    I['Transmission Weight'].default_value=trans; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.06
    def tex(f,data):
        x=t.nodes.new('ShaderNodeTexImage'); x.image=bpy.data.images.load(T+f+'.png',check_existing=True)
        if data: x.image.colorspace_settings.name='Non-Color'
        return x
    if colt: t.links.new(tex(colt,0).outputs[0],I['Base Color'])
    if orm:
        s=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(tex(orm,1).outputs[0],s.inputs[0]); t.links.new(s.outputs[1],I['Roughness']); t.links.new(s.outputs[2],I['Metallic'])
    if nrm:
        k=t.nodes.new('ShaderNodeNormalMap'); k.inputs[0].default_value=ns; t.links.new(tex(nrm,1).outputs[0],k.inputs[1]); t.links.new(k.outputs[0],I['Normal'])
    if emit: I['Emission Color'].default_value=emit
    if emt: t.links.new(tex(emt,0).outputs[0],I['Emission Color'])
    I['Emission Strength'].default_value=es*EM; return m
CER=mat('ceramic','1b1b1e',orm='ceramic_orm',nrm='ceramic_nrm',coat=.55)
WHT=mat('ceramic_white','dcdcd8',orm='ceramic_orm',nrm='ceramic_nrm',coat=.5)
TI=mat('titanium',colt='titanium_col',orm='titanium_orm',nrm='titanium_nrm')
ROD=mat('rod','8c8d90',rough=.28,metal=1)
GLS=mat('black_glass','050506',rough=.04,coat=1)
CLR=mat('clear_glass','e8ecdf',rough=.08,trans=1)
BRD=mat('board',colt='board_col',rough=.42,metal=.35,emt='board_emit',es=3.2)
UI=mat('interface','0b0b0c',rough=.12,coat=1,emt='ui_emit',es=3)
SCR=mat('screen','08080a',rough=.15,coat=.6)
OAK=mat('oak','8a6f55',rough=.55)
SOF=mat('fabric','c9c9c4',rough=.9)
LMP=mat('lamp','fff3d6',emit=lin('ffe9c4'),es=5)
FRO=mat('etched','f4f4f0',rough=.5)
LNS=mat('lens_coat','020203',rough=.02,coat=1)
OFF=mat('light_off','2a2c20',rough=.4)
LGT=mat('lime_light','d4ff3f',emit=LIME,es=7)
WEB=sys.argv[1]=='glb'   # lighter geometry and emission for the browser
GROUP={}
def reg(o,m,g):
    o.data.materials.clear(); o.data.materials.append(m); GROUP.setdefault(g,[]).append(o); return o
def uv_planar(o,s):
    me=o.data; u=(me.uv_layers.active or me.uv_layers.new()).data
    for p in me.polygons:
        n=p.normal; a=(0,1) if abs(n.z)>.6 else ((0,2) if abs(n.y)>abs(n.x) else (1,2))
        for l in p.loop_indices:
            c=me.vertices[me.loops[l].vertex_index].co; u[l].uv=(c[a[0]]/s+.5,c[a[1]]/s+.5)
def rr(w,d,r,n=0):
    n=n or ((5 if r>.2 else 2) if WEB else 12)
    return [(sx*(w/2-r)+r*math.cos(a0+i*math.pi/2/n),sy*(d/2-r)+r*math.sin(a0+i*math.pi/2/n)) for sx,sy,a0 in((1,1,0),(-1,1,math.pi/2),(-1,-1,math.pi),(1,-1,1.5*math.pi)) for i in range(n+1)]
def plate(w,h,z,m,g,d=None,r=.6,hole=None,bev=.022,x=0,y=0,uvs=None):
    d=d or w; c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=max(h/2-bev,.001); c.bevel_depth=bev; c.bevel_resolution=0 if WEB and w<.6 else 1 if WEB else 2; c.offset=-bev
    for pts in [rr(w,d,r)]+([rr(*hole)] if hole else []):
        s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,pts): p.co=(*q,0,1)
    o=bpy.data.objects.new('p',c); S.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o=bpy.data.objects.new('p',me); S.collection.objects.link(o); uv_planar(o,uvs or w); me.transform(__import__('mathutils').Matrix.Translation((x,y,z)))
    for p in me.polygons: p.use_smooth=abs(p.normal.z)<.99 and p.area<.2
    return reg(o,m,g)
def torus(R,r,loc,m,g,rot=(0,0,0),sc=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=48 if WEB else 72,minor_segments=8 if WEB else 12,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; bpy.ops.object.shade_smooth(); return reg(o,m,g)
def cyl(r,h,loc,m,g,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,vertices=24 if WEB else 48,location=loc,rotation=rot); o=bpy.context.object
    b=o.modifiers.new('b','BEVEL'); b.width=min(r,h)*.18; b.segments=3; bpy.ops.object.modifier_apply(modifier='b'); bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object,'shade_auto_smooth') else None; return reg(o,m,g)
# ---------- the Core: five layers of a system
def core(gap):
    z=0; g='core_1_infra'
    plate(3.3,.42,z,TI,g,r=.72); plate(3.2,.07,z+.245,LGT,g,r=.68,hole=(3.08,3.08,.62),bev=.01); plate(3.3,.1,z+.33,CER,g,r=.72)
    for i in range(9): plate(.05,.16,z-.02,GLS,g,d=.03,r=.012,bev=.004,x=-.6+i*.15,y=-1.655)
    z+=gap; g='core_2_data'; plate(3.1,.3,z,CER,g,r=.66,hole=(2.5,2.5,.4)); plate(2.6,.06,z-.12,TI,g,r=.42)
    for i in range(5):
        for j in range(5):
            x,y=(i-2)*.46,(j-2)*.46; plate(.36,.42,z+.1,CLR,g,r=.06,bev=.02,x=x,y=y); plate(.12,.2+.12*((i*3+j*5)%3)/2,z+.06,LGT if (i*7+j*3)%4==0 else TI,g,r=.03,bev=.008,x=x,y=y)
    z+=gap; g='core_3_intelligence'; plate(3.1,.12,z,BRD,g,r=.66); plate(1.15,.14,z+.12,TI,g,r=.12); plate(.92,.1,z+.21,GLS,g,r=.08); plate(1.0,.02,z+.195,LGT,g,r=.1,bev=.004)
    for a in range(4):
        for k in(-.55,0,.55):
            c,s=round(math.cos(a*math.pi/2)),round(math.sin(a*math.pi/2)); plate(.34 if s else .24,.12,z+.11,GLS,g,d=.24 if s else .34,r=.03,bev=.012,x=c*1.02-s*k,y=s*1.02+c*k)
    z+=gap; g='core_4_api'; plate(3.1,.3,z,TI,g,r=.66,hole=(2.6,2.6,.45))
    for i in range(25): plate(.035,.24,z,CER if i%6 else LGT,g,d=2.62,r=.015,bev=.006,x=-1.26+i*.105)
    z+=gap; g='core_5_interface'; plate(3.3,.2,z,CER,g,r=.72,hole=(2.92,2.92,.56)); plate(2.94,.1,z+.02,UI,g,r=.57,uvs=2.94); plate(3.0,.025,z+.095,TI,g,r=.6,hole=(2.9,2.9,.55),bev=.006)
    for x in(-1.28,1.28):
        for y in(-1.28,1.28): cyl(.045,gap*4+.2,(x,y,gap*2),ROD,'core_0_rods')
# ---------- K27: the companion
def se(a,b,c,e1,e2,nu=128,nv=72):
    f=lambda v,e:math.copysign(abs(v)**e,v); V=[]; F=[]
    for j in range(nv+1):
        v=-math.pi/2+math.pi*j/nv
        for i in range(nu):
            u=2*math.pi*i/nu; V.append((a*f(math.cos(v),e1)*f(math.cos(u),e2),b*f(math.cos(v),e1)*f(math.sin(u),e2),c*f(math.sin(v),e1)))
    for j in range(nv):
        for i in range(nu):
            F.append([j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i])
    me=bpy.data.meshes.new('s'); me.from_pydata(V,[],F); me.validate(); o=bpy.data.objects.new('s',me); S.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    uv_planar(o,1.6); bpy.ops.object.shade_smooth(); o.select_set(False); return o
def surf(rows,m,g,thick,closed):
    """Clean grid surface from rows of points, with outward thickness."""
    n=len(rows[0]); V=[p for r in rows for p in r]; F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n if closed else n-1)]
    me=bpy.data.meshes.new('f'); me.from_pydata(V,[],F); o=bpy.data.objects.new('f',me); S.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    me=o.data; f=max(me.polygons,key=lambda p:p.area)
    if f.normal.dot(f.center)<0: me.flip_normals()
    for k,(t,a) in {'SOLIDIFY':(thick,0),'BEVEL':(thick*.3,1)}.items():
        x=o.modifiers.new(k,k)
        if a: x.width=t; x.segments=2; x.limit_method='ANGLE'; x.angle_limit=1
        else: x.thickness=t; x.offset=1
        bpy.ops.object.modifier_apply(modifier=k)
    uv_planar(o,1.6); bpy.ops.object.shade_smooth(); return reg(o,m,g)
P=2/.62
def band(a,b,c,x0,x1,sg,n=64 if sys.argv[1]=='glb' else 96,k=9 if sys.argv[1]=='glb' else 14):
    e=lambda v:math.copysign(abs(v)**(2/P),v)
    return [[(sg*x,b*q*e(math.cos(2*math.pi*i/n)),c*q*e(math.sin(2*math.pi*i/n))) for i in range(n)] for x in [x0+(x1-x0)*math.sin(math.pi/2*j/k) for j in range(k+1)] for q in [max(1-(x/a)**P,0)**(1/P)]]
def visor(a,b,c,w,h,zo,n=72 if sys.argv[1]=='glb' else 112,k=8 if sys.argv[1]=='glb' else 16):
    e=lambda v:math.copysign(abs(v)**.5,v); R=[]
    for j in range(k+1):
        r=j/k; row=[]
        for i in range(n):
            x,z=r*w*e(math.cos(2*math.pi*i/n)),zo+r*h*e(math.sin(2*math.pi*i/n)); row.append((x,-b*max(1-abs(x/a)**P-abs(z/c)**P,0)**(1/P),z))
        R.append(row)
    return R
def k27():
    g='k27_body'; A=(.98,.74,.74,.62,.62)
    reg(se(*A,nu=72,nv=40) if WEB else se(*A),WHT,g)
    B=[q*1.004 for q in A[:3]]
    for sg in(-1,1): surf(band(*B,.70,B[0]*.9995,sg),CER,g,.022,1); surf(band(*B,.655,.70,sg,k=3),TI,g,.034,1)
    surf(visor(*B,.60,.44,.04),GLS,g,.03,1)
    e='k27_eye'; R=(math.pi/2,0,0); torus(.215,.024,(-.13,-.785,.05),LGT,e,R); torus(.27,.016,(-.13,-.775,.05),TI,e,R); cyl(.085,.05,(-.13,-.775,.05),LGT,e,R); cyl(.042,.05,(.30,-.765,.17),LGT,e,R); plate(.2,.05,0,LGT,e,d=.03,r=.012,bev=.004).data.transform(__import__('mathutils').Matrix.Translation((.30,-.77,-.05))@__import__('mathutils').Matrix.Rotation(math.pi/2,4,'X'))
    for s in(-1,1):
        v=f"k27_vane_{'l' if s<0 else 'r'}"; M=__import__('mathutils').Matrix
        X=M.Translation((s*1.27,.05,-.06))@M.Rotation(s*.16,4,'Y')@M.Rotation(math.pi/2,4,'Y')
        for o in(plate(1.02,.13,0,CER,v,d=.62,r=.28,bev=.04),plate(.60,.03,s*.075,TI,v,d=.26,r=.12,bev=.01),plate(.34,.03,s*.092,LGT,v,d=.05,r=.022,bev=.006)): o.data.transform(X)
    t='k27_thruster'; cyl(.40,.10,(0,0,-.77),TI,t); torus(.30,.03,(0,0,-.83),LGT,t); cyl(.2,.08,(0,0,-.82),GLS,t)
    f='k27_fin'; o=plate(.46,.05,0,TI,f,d=.2,r=.09,bev=.015); o.data.transform(__import__('mathutils').Matrix.Translation((.38,.1,.80))@__import__('mathutils').Matrix.Rotation(math.pi/2,4,'X')@__import__('mathutils').Matrix.Rotation(.5,4,'Z')); cyl(.028,.05,(.56,.1,.93),LGT,f)
def join():
    for n,os_ in GROUP.items():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active=os_[0]
        for o in os_: 
            for l in o.data.uv_layers: l.name='UVMap'
        bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); o.name=o.data.name=n
def parent(pref,loc,rot,sc):
    e=bpy.data.objects.new(pref+'root',None); S.collection.objects.link(e)
    for n in GROUP:
        if n.startswith(pref): S.objects[n].parent=e
    e.location=loc; e.rotation_euler=rot; e.scale=(sc,)*3; return e
# ---------- objects for the other pages. Fronts face -Y, up is Z.
from mathutils import Matrix as MX
RX=MX.Rotation(math.pi/2,4,'X')
def stand(objs,x=0,y=0,z=0,extra=None):
    """Turns flat-built parts upright, so their top becomes the front."""
    for o in objs: o.data.transform(MX.Translation((x,y,z))@(extra or MX())@RX)
def tube(pts,r,m,g,res=8):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; c.resolution_u=res; s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
    for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    c.use_fill_caps=True; o=bpy.data.objects.new('t',c); S.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    o=bpy.data.objects.new('t',me); S.collection.objects.link(o); uv_planar(o,1)
    for p in me.polygons: p.use_smooth=True
    return reg(o,m,g)
def ball(r,loc,m,g,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=32,ring_count=16); o=bpy.context.object; o.scale=sc; bpy.ops.object.shade_smooth(); return reg(o,m,g)
def ring(ro,ri,h,z,m,g,bev=.02): return plate(2*ro,h,z,m,g,r=ro-.001,hole=(2*ri,2*ri,ri-.001),bev=bev)
def lines(g,m,w,h,n,z,seed,x=0):
    import random; q=random.Random(seed); out=[]
    for i in range(n):
        L=w*q.uniform(.45,1); out.append(plate(L,.008,z,m,g,d=.035,r=.015,bev=.002,x=x-(w-L)/2,y=h/2-i*h/n))
    return out
def cartridge():
    """cart_screen has clean 0-1 UVs: put the project's screenshot on it."""
    b='cart_body'; o=[plate(3.3,.26,0,TI,b,d=1.9,r=.2,bev=.035),plate(3.12,.05,.14,CER,b,d=1.62,r=.13,y=.05,bev=.012)]
    o+=[plate(.05,.3,0,CER,b,d=1.0,r=.02,bev=.01,x=s*(1.56-i*.0)+s*.075*0,y=.0) for s in(-1,1) for i in(0,)]
    o+=[plate(.16,.16,0,TI,'cart_pins',d=.2,r=.03,bev=.01,x=-1.05+i*.3,y=-1.02) for i in range(8)]
    o+=[plate(.55,.03,.14,LGT,'cart_light',d=.045,r=.02,bev=.005,x=1.2,y=-.86)]
    me=bpy.data.meshes.new('sc'); w,h=1.46,.70; me.from_pydata([(-w,-h+.05,.172),(w,-h+.05,.172),(w,h+.05,.172),(-w,h+.05,.172)],[],[(0,1,2,3)]); u=me.uv_layers.new().data
    for l,c in zip(u,((0,0),(1,0),(1,1),(0,1))): l.uv=c
    s=bpy.data.objects.new('sc',me); S.collection.objects.link(s); o.append(reg(s,SCR,'cart_screen')); stand(o)
def portal():
    """A phone-sized frame with a furnished room deeper than the frame."""
    f='portal_frame'; stand([plate(1.86,.16,0,TI,f,d=3.4,r=.3,hole=(1.62,3.16,.2),bev=.03),plate(1.7,.02,.085,LGT,f,d=3.24,r=.24,hole=(1.66,3.2,.22),bev=.004)])
    r='portal_room'; D=2.5
    def box(w,d,h,x,y,z,m,g=r,rr_=.02,bev=.008): return plate(w,h,z,m,g,d=d,r=rr_,bev=bev,x=x,y=y)
    box(1.7,D,.05,0,D/2+.05,-1.62,OAK); box(1.7,D,.05,0,D/2+.05,1.62,WHT); box(1.7,.05,3.24,0,D+.05,0,WHT); box(.05,D,3.24,-.85,D/2+.05,0,WHT); box(.05,D,3.24,.85,D/2+.05,0,WHT)
    box(1.8,D,.05,0,D/2+.07,-1.67,CER,f); box(1.8,D,.05,0,D/2+.07,1.67,CER,f); box(1.8,.05,3.36,0,D+.09,0,CER,f); box(.05,D,3.36,-.9,D/2+.07,0,CER,f); box(.05,D,3.36,.9,D/2+.07,0,CER,f)
    n='portal_furniture'; box(1.25,.62,.2,.05,1.75,-1.36,SOF,n,.09,.05); box(1.25,.2,.5,.05,2.02,-1.12,SOF,n,.08,.05)
    for s in(-1,1): box(.18,.6,.36,.05+s*.6,1.76,-1.27,SOF,n,.08,.05)
    box(.34,.12,.3,-.2,1.82,-1.1,WHT,n,.05,.04); cyl(.3,.04,(.0,.95,-1.33),TI,n); cyl(.03,.26,(.0,.95,-1.47),TI,n)
    cyl(.012,1.0,(.45,1.0,1.1),GLS,n); ball(.17,(.45,1.0,.55),LMP,'portal_lamp'); box(1.62,.03,.03,0,2.45,1.52,LGT,'portal_lamp',.01,.004)
    plate(.9,.05,.45,GLS,n,d=.03,r=.012,bev=.005,x=-.1,y=2.46); stand([plate(.8,.05,0,GLS,n,d=1.0,r=.04,bev=.012),plate(.5,.02,.03,LGT,n,d=.05,r=.02,bev=.004)],-.15,2.42,.35)
def flow():
    """gateway, then auth, events and tickets, then notifications."""
    P={'gateway':(-1.75,0),'auth':(0,1.15),'events':(0,0),'tickets':(0,-1.15),'notify':(1.75,0)}; plate(4.9,.1,-.36,CER,'flow_base',d=3.5,r=.4)
    for k,(x,y) in P.items():
        g='flow_'+k; plate(.86,.34,-.12,TI,g,r=.16,x=x,y=y,bev=.03); plate(.8,.03,.065,LGT,g,r=.14,x=x,y=y,bev=.006); plate(.86,.2,.18,CER,g,r=.16,x=x,y=y,bev=.03); plate(.5,.03,.29,GLS,g,r=.08,x=x,y=y,bev=.008)
    Z=.05; T=[]
    for y in(1.15,0,-1.15): T.append([(-1.35,y*.18,Z),(-.9,y*.55,Z+.12),(-.4,y,Z)])
    T.append([(.4,-1.15,Z),(1.0,-.75,Z+.16),(1.4,-.2,Z)]); T.append([(.4,0,Z),(.9,0,Z+.14),(1.35,0,Z)])
    for i,t in enumerate(T):
        tube(t,.105,CLR,'flow_tubes'); a,b,c=map(Vector,t); ball(.062,tuple(b),LGT,'flow_capsules',(1.7,1,1)); ball(.055,tuple(a.lerp(b,.45)),LGT if i>2 else TI,'flow_capsules',(1.6,1,1))
        for e in(a,c): torus(.12,.022,tuple(e),TI,'flow_tubes',(0,math.pi/2,0))
def pdf():
    for i in range(6):
        g=f'pdf_sheet_{i+1}'; o=[plate(1.7,.035,0,CLR if i else FRO,g,d=2.3,r=.1,bev=.01)]+lines(g,GLS,1.25,1.8,13,.022,i)
        if i==0: o.append(plate(1.0,.012,.03,LGT,g,d=.11,r=.03,bev=.003,x=-.12,y=.07))
        stand(o,-.75+i*.10,i*.24,i*.03,MX.Rotation(.12,4,'Z'))
    import random; q=random.Random(4)
    for i in range(46):
        t=q.random()**.7; s=.15*(1-.45*t); lit=i%9==0; o=plate(s,s,0,LGT if lit else CLR,'pdf_cubes_lit' if lit else 'pdf_cubes',r=.02,bev=.012)
        o.data.transform(MX.Translation((.45+t*1.75,-.35+q.uniform(-.55,.65),q.uniform(-1.05,1.1)*(1-.35*t)))@MX.Rotation(q.random()*t*2,4,(q.random(),q.random(),1)))
def lens():
    b='lens_barrel'; o=[ring(1.5,1.18,.9,-.35,CER,b,.05),ring(1.42,1.16,.1,.17,TI,b),ring(1.18,.5,.1,-.3,GLS,b)]
    a='lens_ring_a'; o+=[ring(1.62,1.505,.3,-.45,TI,a,.03)]+[plate(.05,.26,-.45,CER,a,d=.075,r=.015,bev=.006) for _ in range(0)]
    for i in range(56):
        k=plate(.035,.24,-.45,TI,a,d=.05,r=.012,bev=.005); k.data.transform(MX.Rotation(i*math.pi/28,4,'Z')@MX.Translation((0,1.63,0))); o.append(k)
    o+=[ring(1.14,.98,.14,.06,TI,'lens_ring_b'),ring(.97,.93,.03,.13,LGT,'lens_ring_b',.006),ring(.92,.74,.16,-.02,CER,'lens_ring_c'),ring(.72,.55,.12,-.1,TI,'lens_ring_c')]
    for i in range(72):
        h=.035+.13*abs(math.sin(i*.55)*math.sin(i*.19+.6)); k=plate(.022,.025,.225,LGT,'lens_wave',d=h,r=.008,bev=.003); k.data.transform(MX.Rotation(i*math.pi/36,4,'Z')@MX.Translation((0,1.30,0))); o.append(k)
    for i in range(7):
        k=plate(.62,.015,-.2,GLS,'lens_iris',d=.42,r=.05,bev=.004); k.data.transform(MX.Rotation(i*2*math.pi/7,4,'Z')@MX.Translation((.12,.42,i*.004))); o.append(k)
    s=ball(.9,(0,0,-.32),LNS,'lens_glass',(1,1,.42)); s.data.transform(MX.Diagonal((1,1,1,1))); bpy.context.view_layer.update(); s.data.transform(s.matrix_world); s.matrix_world=MX(); o.append(s); stand(o)
def archive():
    """arch_plate_* are etched glass. Reuse them for each degree and certificate."""
    f='arch_frame'; plate(2.7,.26,-1.45,TI,f,d=2.9,r=.24,bev=.04); plate(2.6,.04,-1.30,LGT,f,d=2.8,r=.2,hole=(2.5,2.7,.17),bev=.008); plate(2.5,.1,-1.28,CER,f,d=2.7,r=.16)
    for s in(-1,1):
        plate(.09,2.7,.0,TI,f,d=.2,r=.03,bev=.012,x=s*1.24,y=1.2); plate(.07,.09,1.33,TI,f,d=2.5,r=.02,bev=.01,x=s*1.24,y=.05)
    plate(2.55,.09,1.33,TI,f,d=.16,r=.03,bev=.012,y=1.2)
    for s in(-1,1): plate(.07,2.7,.0,TI,f,d=.09,r=.02,bev=.01,x=s*1.24,y=-1.17)
    for i in range(6):
        g=f'arch_plate_{i+1}'; o=[plate(2.05,.07,0,CLR,g,d=2.35,r=.1,bev=.02)]+lines(g,FRO,1.1,1.0,6,.04,i+20,-.25)+[ring(.22,.17,.012,.04,FRO,g,.003)]
        for k in o[-1:]: k.data.transform(MX.Translation((.68,-.78,0)))
        o.append(plate(.5,.014,.042,LGT if i==0 else FRO,g,d=.07,r=.02,bev=.003,x=-.55,y=.85)); stand(o,.0 if i else .32,-1.0+i*.42,0 if i else .16)
def plug():
    h='plug_head'; cyl(.42,.9,(-.75,0,-.2),CER,h,(0,math.pi/2,0)); cyl(.45,.12,(-.33,0,-.2),TI,h,(0,math.pi/2,0)); cyl(.26,.3,(-1.3,0,-.2),CER,h,(0,math.pi/2,0))
    for y,z in((-.16,-.1),(.16,-.1),(0,-.36)): cyl(.05,.42,(-.1,y,z),TI,h,(0,math.pi/2,0))
    tube([(-1.4,0,-.2),(-2.1,.1,-.45),(-2.5,.7,-.8),(-1.6,1.3,-.86),(-.2,1.2,-.86),(1.6,1.5,-.86)],.11,CER,'plug_cable',14)
    k='plug_socket'; o=[plate(1.5,.5,0,TI,k,r=.3,bev=.05),plate(1.25,.06,.26,CER,k,r=.22,bev=.015),ring(.46,.40,.03,.3,OFF,k,.006),plate(.84,.05,.27,GLS,k,r=.41,bev=.01)]
    for q in o: q.data.transform(MX.Translation((1.45,0,-.2))@MX.Rotation(-math.pi/2,4,'Y'))
SETS={'cart_':cartridge,'portal_':portal,'flow_':flow,'pdf_':pdf,'lens_':lens,'arch_':archive,'plug_':plug}
if sys.argv[1]=='glb':
    core(.5); k27(); [f() for f in SETS.values()]; join()
    for p in('core_','k27_',*SETS):
        r=parent(p,(0,0,0),(0,0,0),1); bpy.ops.object.select_all(action='DESELECT'); r.select_set(True); [c.select_set(True) for c in r.children]
        bpy.ops.export_scene.gltf(filepath=f'{sys.argv[2]}/{p[:-1]}.glb',use_selection=True,export_format='GLB',export_yup=True); print(p,sum(len(c.data.polygons) for c in r.children))
else:
    one=sys.argv[5] if len(sys.argv)>5 else None   # render one object, for example cart_
    if one: SETS[one](); join(); parent(one,(-.35,0,.05),(0,0,math.radians({'plug_':32,'portal_':-13}.get(one,-24))),1)
    else:
        core(.92); k27(); join(); parent('core_',(2.35,1.0,-1.72),(0,0,math.radians(33)),.86); parent('k27_',(-.35,-2.6,.25),(math.radians(4),math.radians(-7),math.radians(17)),.86)
    S.render.film_transparent=True
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=lin('141416'); w.node_tree.nodes['Background'].inputs[1].default_value=2.2
    def area(loc,to,e,sx,sy,col='ffffff'):
        l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=lin(col)[:3]; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area((-5,-6,6.5),(0,-1,0),1050,5,3); area((7,1.5,4.5),(2,0,0),1300,1.6,6); area((-4,5,4),(0,0,0),1100,7,1.4); area((1.5,-8,-.5),(2,0,-.5),330,7,1.2); area((6,5,-1),(2,0,-1),260,.6,5,'d4ff3f')
    c=bpy.data.cameras.new('c'); c.lens=50; o=bpy.data.objects.new('c',c); S.collection.objects.link(o); o.location=(.15,-13.6,3.2); o.rotation_euler=(Vector((-.35,0,.05))-o.location).to_track_quat('-Z','Y').to_euler(); S.camera=o
    if one: o.location=(-.35,-9.6,3.4); o.rotation_euler=(Vector((-.35,0,-.05))-o.location).to_track_quat('-Z','Y').to_euler(); c.lens=50
    c.dof.use_dof=not one; c.dof.focus_distance=11; c.dof.aperture_fstop=2.4
    W=int(sys.argv[3]); S.render.engine='CYCLES'; S.cycles.samples=int(sys.argv[4]); S.cycles.use_denoising=True; S.cycles.max_bounces=8; S.render.resolution_x=W; S.render.resolution_y=W*9//16; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.render.filepath=os.path.abspath(sys.argv[2]); bpy.ops.render.render(write_still=True)
