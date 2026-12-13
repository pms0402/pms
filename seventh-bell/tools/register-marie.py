"""Measure two authored atlases. Read PNGs; write registration, never image pixels."""
from pathlib import Path
from PIL import Image
import json, statistics
root=Path(__file__).resolve().parents[1]
def matte(p):
 r,g,b,a=p
 return r>160 and r>g*2.4 and b<90 or r>170 and g>130 and b<75 and min(r,g)>b*2.8

def groups(pixels):
 todo=set(pixels);result=[]
 while todo:
  pending=[todo.pop()];part=[]
  while pending:
   x,y=pending.pop();part.append((x,y))
   for dx,dy in[(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1),(2,0),(-2,0),(0,2),(0,-2)]:
    q=x+dx,y+dy
    if q in todo:todo.remove(q);pending.append(q)
  result.append(part)
 return result
layouts={};rigs={}
for name in ['marie-rework','marie-awakened']:
 im=Image.open(root/'assets'/f'{name}.png').convert('RGBA');fw=im.width/8;fh=im.height/8;source=[]
 for row in range(8):
  line=[]
  for col in range(8):
   fx,fy=round(col*fw),round(row*fh);ex,ey=round((col+1)*fw),round((row+1)*fh)
   p={(x-fx,y-fy):im.getpixel((x,y))for y in range(fy,ey)for x in range(fx,ex)if im.getpixel((x,y))[3]>=150 and not matte(im.getpixel((x,y)))}
   actor=max(groups(p),key=len);p={k:p[k]for k in actor};line.append((fx,fy,p))
  source.append(line)
 first=source[0][0][2];y0=min(y for x,y in first);floor=max(y for x,y in first)+1
 feet=[x for x,y in first if y>=floor-5];centre=(min(feet)+max(feet))/2;scale=94/(floor-y0)
 cells=[];bells=[];hands=[];bounds=[]
 for row,line in enumerate(source):
  cr=[];br=[];hr=[];wr=[]
  for col,(fx,fy,p)in enumerate(line):
   left=min(x for x,y in p);right=max(x for x,y in p);top=min(y for x,y in p);bottom=max(y for x,y in p)+1
   sole=bottom
   cr.append([fx+left,fy+top,right-left+1,bottom-top,fx+centre,fy+sole])
   bronze=[(x,y)for(x,y),(r,g,b,a)in p.items()if x>centre+5 and fh*.3<y<fh*.77 and r>75 and r>g*1.08 and b<g*.78]
   if bronze:
    chunks=[q for q in groups(bronze)if len(q)>=3]
    chosen=max(chunks,key=lambda q:statistics.mean(x for x,y in q))if chunks else bronze
    bell=(statistics.mean(x for x,y in chosen),statistics.mean(y for x,y in chosen))
   else:bell=(centre+23,sole-49)
   skin=[(x,y)for(x,y),(r,g,b,a)in p.items()if x>centre+12 and y>fh*(.13 if row==4 else .36)and r>135 and g>105 and b>70 and .55<b/r<.83 and .70<g/r<.97]
   if skin:
    edge=max(x for x,y in skin);chosen=[(x,y)for x,y in skin if x>=edge-3];hand=(statistics.mean(x for x,y in chosen),statistics.mean(y for x,y in chosen))
   else:hand=bell
   conv=lambda q:[round(96+(q[0]-centre)*scale,3),round(180+(q[1]-sole)*scale,3)]
   br.append(conv(bell));hr.append(conv(hand));wr.append([round(96+(left-centre)*scale),round(180+(top-sole)*scale),round((right-left+1)*scale),round((bottom-top)*scale)])
  cells.append(cr);bells.append(br);hands.append(hr);bounds.append(wr)
 layouts[name]={'scale':scale,'bottom':180,'cells':cells};rigs[name]={'cols':8,'rows':8,'size':192,'root':96,'foot':180,'bells':bells,'hands':hands,'bounds':bounds}
 print(name,'source',im.size,'referenceHeight',floor-y0,'centre',centre,'scale',scale,'ringBell',bells[1][4])
(root/'src'/'marie-registration.js').write_text('// Measured from the original PNGs by tools/register-marie.py.\nexport const MARIE_LAYOUT='+json.dumps(layouts,separators=(',',':'))+';\nexport const MARIE_RIG='+json.dumps(rigs,separators=(',',':'))+';\n')
