"""Read the authored PNGs and emit metadata. Never alter their image pixels."""
from pathlib import Path
from PIL import Image
import json
import math
import statistics

ROOT = Path(__file__).resolve().parents[1]
CONFIG = [('brag-forged', 8, 8), ('brag-overheated', 8, 8),
          ('brag-reactions', 6, 4), ('brag-stride', 6, 4)]
NATIVE_HEIGHT = 116


def matte(p):
    r, g, b, _ = p
    return (r >= 130 and r > g * 2.35 and r > b * 1.5 and b < 100
            or r >= 140 and g >= 110 and b < 70 and g >= r * .8 and min(r, g) > b * 2.6
            or g >= 95 and g > r * 1.2 and g > b * 1.75)


def groups(points):
    """The same two-pixel connectivity as offline removeDetachedInk()."""
    todo = set(points)
    result = []
    while todo:
        pending = [todo.pop()]
        part = []
        while pending:
            x, y = pending.pop()
            part.append((x, y))
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    q = (x + dx, y + dy)
                    if q in todo:
                        todo.remove(q)
                        pending.append(q)
        result.append(part)
    return result


def centre(part):
    return statistics.mean(x for x, y in part), statistics.mean(y for x, y in part)


def gold(p):
    r, g, b, _ = p
    return r > 105 and g > 78 and b > 22 and .61 < g/r < .96 and .25 < b/g < .83 and b/r < .56 and r-g > 4


def skin(p):
    r, g, b, _ = p
    return r > 105 and g > 70 and b > 43 and .60 < g/r < .88 and .48 < b/r < .76 and r-g > 12


def select(part, target, max_distance=35):
    if not part:
        return target
    eligible = [q for q in groups(part) if len(q) >= 3]
    if not eligible:
        return target
    selected = min(eligible, key=lambda q: math.dist(centre(q), target))
    point = centre(selected)
    return point if math.dist(point, target) <= max_distance else target


def hammer_target(name, row, col, fw, fh):
    # A source landmark window identifies the existing engraved hammer face;
    # this is presentation metadata, not a replacement collision endpoint.
    if name == 'brag-reactions':
        targets = [( .80, .75), (.68, .87), (.69, .88), (.72 if col < 3 else .85, .88)]
        x, y = targets[row]
    elif name == 'brag-stride' or row in (0, 1):
        x, y = .82, .73
    elif row == 2:
        x, y = [(.82,.73),(.82,.73),(.80,.71),(.36,.60),(.31,.49),(.25,.30),(.24,.23),(.25,.19)][col]
    elif row == 3:
        x, y = [(.28,.14),(.32,.21),(.80,.76),(.78,.81),(.81,.74),(.81,.74),(.81,.74),(.81,.74)][col]
    else:
        x, y = .29, .89 if row == 7 else .82
    return x * fw, y * fh


def main():
    layouts, rigs = {}, {}
    for name, cols, rows in CONFIG:
        path = ROOT/'assets'/f'{name}.png'
        if not path.exists():
            continue
        image = Image.open(path).convert('RGBA')
        fw, fh = image.width/cols, image.height/rows
        source = []
        for row in range(rows):
            line = []
            for col in range(cols):
                fx, fy = round(col*fw), round(row*fh)
                ex, ey = round((col+1)*fw), round((row+1)*fh)
                pixels = {(x-fx, y-fy): image.getpixel((x, y))
                          for y in range(fy, ey) for x in range(fx, ex)
                          if image.getpixel((x, y))[3] >= 150 and not matte(image.getpixel((x, y)))}
                actor = max(groups(pixels), key=len)
                line.append((fx, fy, ex-fx, ey-fy, {k: pixels[k] for k in actor}))
            source.append(line)
        neutral = source[0][0][4]
        top, sole = min(y for x, y in neutral), max(y for x, y in neutral)+1
        foot = [x for x, y in neutral if y >= sole-5]
        axis = (min(foot)+max(foot))/2
        scale = NATIVE_HEIGHT/(sole-top)
        cells, hammers, hands, chests, bounds, margins = [], [], [], [], [], []
        for row, line in enumerate(source):
            cr, hr, ar, tr, br, mr = [], [], [], [], [], []
            for col, (fx, fy, cw, ch, p) in enumerate(line):
                left, right = min(x for x, y in p), max(x for x, y in p)+1
                top, sole = min(y for x, y in p), max(y for x, y in p)+1
                cr.append([fx+left, fy+top, right-left, sole-top, fx+axis, fy+sole])
                conv = lambda q: [round(96+(q[0]-axis)*scale, 3), round(180+(q[1]-sole)*scale, 3)]
                gold_points = [point for point, color in p.items() if gold(color)]
                hammer = select(gold_points, hammer_target(name, row, col, cw, ch))
                # Ember slots identify the chest independently of the tool.
                chest_target = (axis+(sole-top)*.19, top+(sole-top)*.48)
                chest = select([point for point in gold_points
                                if axis-10 < point[0] < axis+cw*.38
                                and top+(sole-top)*.25 < point[1] < top+(sole-top)*.76], chest_target)
                flesh = [point for point, color in p.items() if skin(color)
                         and point[0] > axis+10 and point[1] > top+(sole-top)*.32]
                if flesh:
                    edge = max(x for x, y in flesh)
                    hand = centre([q for q in flesh if q[0] >= edge-3])
                else:
                    hand = (axis+21/scale, sole-49/scale)
                hr.append(conv(hammer)); ar.append(conv(hand)); tr.append(conv(chest))
                br.append([round(96+(left-axis)*scale,3), round(180+(top-sole)*scale,3),
                           round((right-left)*scale,3), round((sole-top)*scale,3)])
                mr.append([left, top, cw-right, ch-sole])
            cells.append(cr); hammers.append(hr); hands.append(ar); chests.append(tr); bounds.append(br); margins.append(mr)
        layouts[name] = {'scale': scale, 'bottom': 180, 'cells': cells}
        rigs[name] = {'cols': cols, 'rows': rows, 'size': 192, 'root': 96, 'foot': 180,
                      'hammers': hammers, 'hands': hands, 'chests': chests, 'bounds': bounds,
                      'sourceMargins': margins}
        warnings = [(r,c,margins[r][c]) for r in range(rows) for c in range(cols) if min(margins[r][c]) <= 2]
        print(name, 'source', image.size, 'neutralHeight', NATIVE_HEIGHT/scale,
              'axis', axis, 'scale', round(scale,9), 'marginWarnings', warnings)
        if cols == 8:
            hammer = hammers[3][2]
            print(' contact hammer landmark relative to sole', [round(hammer[0]-96,3),round(hammer[1]-180,3)],
                  'casting hand', [round(hands[4][4][0]-96,3),round(hands[4][4][1]-180,3)])
    (ROOT/'src'/'brag-registration.js').write_text(
        '// Measured from the original PNGs by tools/register-brag.py.\n'
        'export const BRAG_LAYOUT='+json.dumps(layouts,separators=(',',':'))+';\n'
        'export const BRAG_RIG='+json.dumps(rigs,separators=(',',':'))+';\n')


if __name__ == '__main__':
    main()
