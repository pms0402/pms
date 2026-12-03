"""Measure authored Edran pixels and weapon landmarks. Does not edit images."""
from pathlib import Path
from PIL import Image
import json,statistics,math
root=Path(__file__).resolve().parents[1]
names=['body','cleave','slam','rush','unbound','finale','unbound-slam','unbound-body','unbound-cleave']
layouts={};rigs={};common_scale=None;common_centre=None

def components(points):
 remaining=set(points);result=[]
 while remaining:
  pending=[remaining.pop()];group=[]
  while pending:
   x,y=pending.pop();group.append((x,y))
   for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1),(2,0),(-2,0),(0,2),(0,-2)]:
    p=(x+dx,y+dy)
    if p in remaining:remaining.remove(p);pending.append(p)
  if len(group)>=12:result.append(group)
 return result

def blade_points(pixels,centre,sole,forward=False):
 groups=components([(x,y)for (x,y),(r,g,b,a) in pixels.items()if min(r,g,b)>118 and max(r,g,b)-min(r,g,b)<42])
 def score(points):
  mx=statistics.mean(p[0]for p in points);my=statistics.mean(p[1]for p in points)
  xx=statistics.mean((x-mx)**2 for x,y in points);yy=statistics.mean((y-my)**2 for x,y in points);xy=statistics.mean((x-mx)*(y-my)for x,y in points)
  disc=math.sqrt((xx-yy)**2+4*xy*xy);ratio=(xx+yy+disc)/(xx+yy-disc+.01)
  return math.sqrt(max(0,xx+yy+disc))*min(12,ratio) if ratio>3 else 0
 group=max(groups,key=score)if groups else list(pixels)
 waist=(centre+5,sole-65)
 tip=max(group,key=lambda p:(p[0]-waist[0])**2+(p[1]-waist[1])**2)
 if forward:
  metal=[p for p,(r,g,b,a)in pixels.items()if p[0]>centre+10 and min(r,g,b)>118 and max(r,g,b)-min(r,g,b)<42]
  if metal:
   tip=max(metal,key=lambda p:p[0]);group=min(groups,key=lambda points:min((x-tip[0])**2+(y-tip[1])**2 for x,y in points))if groups else metal
 hand=min(group,key=lambda p:(p[0]-waist[0])**2+(p[1]-waist[1])**2)
 return tip,hand

def remove_matte(pixels,w,h):
 seen=set();pending=[]
 def offer(x,y):
  if x<0 or y<0 or x>=w or y>=h or (x,y)in seen:return
  seen.add((x,y));p=pixels.get((x,y),(0,0,0,0));r,g,b,a=p
  if a>=150 and(min(r,g,b)<=208 or max(r,g,b)-min(r,g,b)>=25):return
  pending.append((x,y))
 for x in range(w):offer(x,0);offer(x,h-1)
 for y in range(h):offer(0,y);offer(w-1,y)
 while pending:
  x,y=pending.pop();pixels.pop((x,y),None)
  for dx,dy in[(1,0),(-1,0),(0,1),(0,-1)]:offer(x+dx,y+dy)
 return pixels

for name in names:
 id='edran-remade-'+name;im=Image.open(root/'assets'/f'{id}.png').convert('RGBA');fw=im.width/6;fh=im.height/4
 first={(x,y):im.getpixel((x,y)) for y in range(round(fh))for x in range(round(fw))if im.getpixel((x,y))[3]>=150}
 if name=='unbound-body':first=remove_matte(first,round(fw),round(fh))
 floor=max(y for x,y in first);feet=[x for(x,y),p in first.items()if y>=floor-8 and max(p[:3])<180];centre=(min(feet)+max(feet))/2
 if common_scale is None:common_scale=84/(floor-min(y for x,y in first)+1);common_centre=centre
 centre=common_centre
 common_scale=84/(floor-min(y for x,y in first)+1)
 cells=[];tips=[];hands=[];shields=[]
 for row in range(4):
  cells.append([]);tips.append([]);hands.append([]);shields.append([])
  for col in range(6):
   fx=round(col*fw);fy=round(row*fh);right=round((col+1)*fw);bottom=round((row+1)*fh)
   pixels={(x-fx,y-fy):im.getpixel((x,y))for y in range(fy,bottom)for x in range(fx,right)if im.getpixel((x,y))[3]>=150}
   if name=='unbound-body':pixels=remove_matte(pixels,right-fx,bottom-fy)
   if name!='finale':
    actor=max(components(list(pixels)),key=len);pixels={p:pixels[p]for p in actor}
   x0=min(x for x,y in pixels);x1=max(x for x,y in pixels);y0=min(y for x,y in pixels);y1=max(y for x,y in pixels)
   feet=[y for(x,y),p in pixels.items()if abs(x-centre)<48 and y>fh*.66 and max(p[:3])<170]
   sole=max(feet)+1 if feet else y1+1
   if name=='finale'and row==3 and col==5:sole=y1+1
   cells[row].append([fx+x0,fy+y0,x1-x0+1,y1-y0+1,fx+centre,fy+sole])
   index=row*6+col;overhead=name in ['cleave','unbound-cleave']and 5<=index<=10 or name in ['slam','unbound-slam']and 6<=index<=10 or name=='unbound'and(index in[1,2,3]or 16<=index<=20)
   tip,hand=blade_points(pixels,centre,sole,not overhead)
   bronze=[(x,y)for(x,y),(r,g,b,a)in pixels.items()if x>centre+15 and 70<y<235 and r>70 and r>g*1.08 and g>b*1.12]
   if bronze:
    edge=max(x for x,y in bronze);edgeys=sorted(y for x,y in bronze if x>=edge-2);shield=(edge,edgeys[int((len(edgeys)-1)*.7)])
   else:shield=(centre+55,sole-50)
   convert=lambda p:[round(96+(p[0]-centre)*common_scale,3),round(179+(p[1]-sole)*common_scale,3)]
   tips[row].append(convert(tip));hands[row].append(convert(hand));shields[row].append(convert(shield))
 layouts[id]={'scale':common_scale,'bottom':179,'cells':cells}
 rigs[id]={'cols':6,'rows':4,'size':256,'root':96,'foot':179,'tips':tips,'hands':hands,'shields':shields}
 print(id,'source origin',centre,'scale',round(common_scale,4),'contact13',tips[2][0],hands[2][0])
(root/'src'/'edran-registration.js').write_text('// Measured by tools/register-edran.py; original PNGs are unchanged.\nexport const EDRAN_LAYOUT='+json.dumps(layouts,separators=(',',':'))+';\nexport const EDRAN_RIG='+json.dumps(rigs,separators=(',',':'))+';\n')
