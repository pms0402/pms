"""Measure actor PNGs and write registration metadata; never edit image pixels.

One anatomical scale is measured for each atlas. Airborne poses register the
head against the standing reference, rather than moving a tucked foot down to
the physical floor. Landing, hurt and patrol poses retain a grounded sole.
"""
from pathlib import Path
from PIL import Image
import json
import statistics

ROOT = Path(__file__).resolve().parents[1]
CONFIG = [
    ('patrol-coherent', 6, 8, 128, 64, 120, (0, 0)),
    ('patrol-coherent-actions', 6, 4, 128, 64, 120, (0, 0)),
    ('hero-air', 6, 4, 128, 64, 120, (3, 5)),
]

# Landmark windows were placed on the visible closed right fists, not inferred
# from the outer cloak silhouette. Each centre snaps to opaque glove pixels.
HERO_FIST_TARGETS = [
    [(178,150),(180,150),(181,136),(181,124),(179,111),(171,99)],
    [(179,103),(179,109),(179,117),(180,123),(178,135),(171,141)],
    [(175,140),(175,145),(176,155),(174,148),(173,143),(174,130)],
    [(170,125),(175,112),(173,114),(172,122),(174,127),(170,125)],
]


def fringe(rgb):
    r,g,b = rgb[:3]
    return (r>200 and g<70 and b<70 or g>100 and g>r*1.4 and g>b*1.6
            or b>170 and b>r*1.8 and b>g*1.5 or r>180 and g>150 and b<60)


def points(image, x0, y0, x1, y1):
    p = {(x-x0, y-y0): image.getpixel((x, y))
            for y in range(y0, y1) for x in range(x0, x1)
            if image.getpixel((x, y))[3] >= 150 and not fringe(image.getpixel((x,y)))}
    # Match the compiler's two-pixel connectivity cleanup, so isolated export
    # ink can never become a crown, sole or hand landmark.
    todo, groups = set(p), []
    while todo:
        stack, group = [todo.pop()], []
        while stack:
            x,y = stack.pop();group.append((x,y))
            for dy in range(-2,3):
                for dx in range(-2,3):
                    q=(x+dx,y+dy)
                    if q in todo:
                        todo.remove(q);stack.append(q)
        groups.append(group)
    actor=max(groups,key=len)
    return {q:p[q] for q in actor}


def box(p):
    return (min(x for x,y in p), min(y for x,y in p),
            max(x for x,y in p)+1, max(y for x,y in p)+1)


def head_centre(p, hero=False):
    left, top, right, bottom = box(p)
    height = bottom-top
    # The upper 12% contains crown/helmet, above scarf and extended weapons.
    xs = [x for (x,y),rgb in p.items() if y < top+height*.12
          and (hero or max(rgb[:3])-min(rgb[:3]) < 45)]
    return statistics.median(xs)


def fist(p, target):
    tx, ty = target
    candidates = [q for q in p if abs(q[0]-tx) <= 16 and abs(q[1]-ty) <= 12]
    if not candidates:
        raise ValueError('No opaque fist at landmark '+str(target))
    # The outer half of the fist is the visible grip. Retain an actual opaque
    # pixel as the anchor instead of inventing a coordinate outside the hand.
    edge = max(x for x,y in candidates)
    candidates = [q for q in candidates if q[0] >= edge-3]
    return min(candidates, key=lambda q:(q[0]-tx)**2+(q[1]-ty)**2)


def main():
    layouts, rigs = {}, {}
    for name, cols, rows, size, root, foot, neutral_at in CONFIG:
        image = Image.open(ROOT/'assets'/f'{name}.png').convert('RGBA')
        fw, fh = image.width/cols, image.height/rows
        source = []
        for row in range(rows):
            line = []
            for col in range(cols):
                fx, fy = round(col*fw), round(row*fh)
                ex, ey = round((col+1)*fw), round((row+1)*fh)
                p = points(image, fx, fy, ex, ey)
                line.append((fx,fy,ex-fx,ey-fy,p))
            source.append(line)
        neutral = source[neutral_at[0]][neutral_at[1]][4]
        _, neutral_top, _, neutral_sole = box(neutral)
        height = neutral_sole-neutral_top
        scale = 60/height
        hero = name == 'hero-air'
        axis = head_centre(neutral, hero)-3/scale
        cells, bounds, margins, hands, crowns = [], [], [], [], []
        for row, line in enumerate(source):
            cr, br, mr, hr, tr = [], [], [], [], []
            for col, (fx,fy,cw,ch,p) in enumerate(line):
                left, top, right, sole = box(p)
                # Airborne heads follow the player's physical trajectory. A
                # folded leg moves inside that frame, never pulls the body up.
                airborne = hero and row < 2
                centre = head_centre(p, True)-3/scale if airborne else axis
                anchor = top+height if airborne else sole
                cr.append([fx+left,fy+top,right-left,sole-top,fx+centre,fy+anchor])
                convert = lambda q:[round(root+(q[0]-centre)*scale,3),round(foot+(q[1]-anchor)*scale,3)]
                br.append([round(root+(left-centre)*scale,3),round(foot+(top-anchor)*scale,3),
                           round((right-left)*scale,3),round((sole-top)*scale,3)])
                mr.append([left,top,cw-right,ch-sole])
                tr.append(convert((head_centre(p,hero),top)))
                if hero:
                    hr.append(convert(fist(p,HERO_FIST_TARGETS[row][col])))
            cells.append(cr); bounds.append(br); margins.append(mr); crowns.append(tr)
            if hero:
                hands.append(hr)
        layouts[name] = {'scale':scale,'bottom':foot,'cells':cells}
        rig = {'cols':cols,'rows':rows,'coordinateSize':size,'size':size,
               'root':root,'foot':foot,'bounds':bounds,'crowns':crowns,
               'sourceMargins':margins,'neutral':list(neutral_at),'neutralHeight':60}
        if hero:
            rig['hands'] = hands
        if name == 'patrol-coherent':
            rig['excluded'] = [[7,5]]
        rigs[name] = rig
        warnings = [(r,c,margins[r][c]) for r in range(rows) for c in range(cols) if min(margins[r][c]) <= 2]
        print(name,'source',image.size,'neutralHeight',height,'axis',round(axis,4),
              'scale',round(scale,9),'warnings',warnings)
    out = ('// Source landmarks measured by tools/register-actors.py; PNG pixels are unchanged.\n'
           'export const ACTOR_LAYOUT='+json.dumps(layouts,separators=(',',':'))+';\n'
           'export const ACTOR_RIG='+json.dumps(rigs,separators=(',',':'))+';\n')
    (ROOT/'src'/'actor-registration.js').write_text(out)


if __name__ == '__main__':
    main()
