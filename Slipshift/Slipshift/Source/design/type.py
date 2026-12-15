"""Build the angular display face and the two lockups used in Slipshift."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.pens.transformPen import TransformPen
out=Path(__file__).resolve().parents[1]/'dist/art'
shapes={
'A':(88,'M0 100V17L17 0H71L88 17V100H62V70H26V100Z M26 47H62V27L58 23H30L26 27Z'),
'B':(87,'M0 0H70L85 15V40L76 49L87 60V85L72 100H0Z M26 40H55L59 36V26L55 22H26Z M26 78H56L61 73V65L56 60H26Z'),
'C':(85,'M17 0H69L85 16V39H59V28L54 23H31L26 28V72L31 77H54L59 72V61H85V84L69 100H17L0 83V17Z'),
'D':(87,'M0 0H69L87 18V82L69 100H0Z M26 77H55L61 71V29L55 23H26Z'),
'E':(77,'M0 0H77V23H26V39H70V61H26V77H77V100H0Z'),
'F':(76,'M0 0H76V24H27V42H69V65H27V100H0Z'),
'G':(89,'M17 0H84V23H31L26 28V72L31 77H63V62H43V41H89V100H17L0 83V17Z'),
'H':(90,'M0 0H27V38H63V0H90V100H63V62H27V100H0Z'),
'I':(28,'M0 0H28V100H0Z'),
'J':(79,'M53 0H79V83L62 100H16L0 84V60H26V72L31 77H48L53 72Z'),
'K':(90,'M0 0H27V38H35L59 0H90L57 48L90 100H58L35 61H27V100H0Z'),
'L':(74,'M0 0H28V76H74V100H0Z'),
'M':(110,'M0 0H30L55 49L80 0H110V100H85V42L65 82H45L25 42V100H0Z'),
'N':(92,'M0 0H27L66 57V0H92V100H65L26 44V100H0Z'),
'O':(88,'M17 0H71L88 17V83L71 100H17L0 83V17Z M26 72L31 77H57L62 72V28L57 23H31L26 28Z'),
'P':(88,'M0 0H71L88 17V52L71 69H27V100H0Z M27 46H56L61 41V28L56 23H27Z'),
'Q':(89,'M17 0H71L88 17V77L79 86L91 100H17L0 83V17Z M26 72L31 77H49L42 67L55 57L62 64V28L57 23H31L26 28Z'),
'R':(89,'M0 0H71L87 16V49L71 65L91 100H61L43 67H26V100H0Z M26 45H56L61 40V27L57 23H26Z'),
'S':(90,'M17 0H90V23H32L27 28V38H73L90 55V83L73 100H0V77H58L63 72V62H17L0 45V17Z'),
'T':(88,'M0 0H88V24H58V100H30V24H0Z'),
'U':(88,'M0 0H26V72L31 77H57L62 72V0H88V83L71 100H17L0 83Z'),
'V':(94,'M0 0H29L47 67L66 0H94L62 100H32Z'),
'W':(124,'M0 0H26L39 62L52 6H72L85 62L98 0H124L101 100H73L62 53L51 100H23Z'),
'X':(94,'M0 0H31L47 31L64 0H94L63 49L95 100H64L47 68L30 100H0L31 49Z'),
'Y':(92,'M0 0H30L46 36L62 0H92L60 61V100H32V61Z'),
'Z':(83,'M0 0H83V23L35 77H83V100H0V77L48 23H0Z'),
'0':(79,'M16 0H63L79 16V84L63 100H16L0 84V16Z M25 73L30 78H49L54 73V27L49 22H30L25 27Z'),
'1':(79,'M12 17L37 0H59V100H33V29L12 39Z'),
'2':(79,'M0 16L16 0H63L79 16V45L64 60L26 67V78H79V100H0V62L15 47L54 40V26L50 22H29L25 26V34H0Z'),
'3':(79,'M0 0H63L79 16V39L69 49L79 59V84L63 100H0V78H49L54 73V65L49 60H18V39H49L54 34V26L50 22H0Z'),
'4':(79,'M0 0H25V52H47V13H72V52H81V74H72V100H47V74H0Z'),
'5':(79,'M0 0H77V22H25V37H63L79 53V84L63 100H0V78H49L54 73V64L49 59H0Z'),
'6':(79,'M16 0H75V22H30L25 27V39H64L79 54V84L63 100H16L0 84V16Z M25 74L29 78H50L54 74V63L50 59H25Z'),
'7':(79,'M0 0H79V22L43 100H14L52 23H0Z'),
'8':(79,'M16 0H63L79 16V39L69 49L79 59V84L63 100H16L0 84V59L10 49L0 39V16Z M25 35L29 39H50L54 35V26L50 22H29L25 26Z M25 74L29 78H50L54 74V64L50 60H29L25 64Z'),
'9':(79,'M16 0H63L79 16V84L63 100H4V78H49L54 73V61H15L0 46V16Z M25 37L29 41H54V26L50 22H29L25 26Z'),
'.':(24,'M0 76H24V100H0Z'),',':(24,'M0 76H24V100L11 115H0L6 100H0Z'),
':':(22,'M0 20H22V42H0Z M0 69H22V91H0Z'),
'+':(72,'M0 40H25V14H47V40H72V62H47V88H25V62H0Z'),
'-':(48,'M0 40H48V62H0Z'),'/':(55,'M35 0H56L20 100H0Z'),
'!':(26,'M0 0H26L23 68H3Z M0 77H26V100H0Z'),
' ':(35,''), "'":(20,'M0 0H20L14 30H0Z')
}
font=FontBuilder(1000,isTTF=True)
cmap={ord(c):"u%04X"%ord(c) for c in shapes}
font.setupGlyphOrder(['.notdef',*cmap.values()])
font.setupCharacterMap(cmap)
glyphs={'.notdef':TTGlyphPen(None).glyph()}
metrics={'.notdef':(480,0)}
for c,(w,p) in shapes.items():
    pen=TTGlyphPen(None)
    if p:parse_path(p,TransformPen(pen,(8,0,0,-8,36,800)))
    glyphs[cmap[ord(c)]]=pen.glyph()
    metrics[cmap[ord(c)]]=(w*8+72,132 if c=='1' else 36 if p else 0)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=900,descent=-100)
font.setupNameTable({'familyName':'Slipshift','styleName':'Regular','psName':'Slipshift-Regular'})
font.setupOS2(sTypoAscender=900,sTypoDescender=-100,usWinAscent=900,usWinDescent=120,sCapHeight=800)
font.setupPost()
font.save(out/'racer.ttf')

def logo(stacked=False):
    paths=[]
    for i,word in enumerate(['SLIP','SHIFT']):
        x=0
        pp=''
        for c in word:
            w,p=shapes[c]
            pp+=f'<path transform="translate({x} 0)" d="{p}"/>'
            x+=w+7
        paths.append((pp,x-7))
    (a,w),(b,v)=paths
    total=w+v+13
    W,H=(v+124,272) if stacked else (total+235,164)
    body=f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}">
<defs>
<linearGradient id="ice" x2="0" y2="1">
<stop stop-color="#fff"/><stop offset=".29" stop-color="#f4fbff"/><stop offset=".48" stop-color="#bbe7ff"/><stop offset=".49" stop-color="#7d9af4"/><stop offset=".505" stop-color="#a6b6ff"/><stop offset=".7" stop-color="#e0f4ff"/><stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#bac8ff"/></linearGradient>
<linearGradient id="fire" x2="0" y2="1">
<stop stop-color="#fffb99"/><stop offset=".25" stop-color="#ffd553"/><stop offset=".49" stop-color="#ff9d2d"/><stop offset=".5" stop-color="#ff772e"/><stop offset=".76" stop-color="#ff484c"/><stop offset="1" stop-color="#ff2570"/></linearGradient>
<linearGradient id="bevel" x2="0" y2="1"><stop stop-color="#fffece"/><stop offset=".6" stop-color="#ff6345"/><stop offset="1" stop-color="#ff6c93"/></linearGradient>
<path id="spark" d="M-25 0L-5 -2L-2 -5L0 -23L2 -5L5 -2L25 0L5 2L2 5L0 23L-2 5L-5 2Z" fill="white"/>
<g id="l">{a}</g><g id="r">{b}</g>
</defs>'''
    x,y=(W/2-w/2+28,17) if stacked else (W/2-total/2+16,22)
    points=[(x,y,'l'),(W/2-v/2+3 if stacked else x+w+13, y+109 if stacked else y,'r')]
    for i,(x,y,k) in enumerate(points):
        body+=f'<g transform="translate({x} {y}) skewX(-15)">'
        for n,stroke,fill,width in [(13,'#180932','#180932',15),(10,'#27103d','#27103d',14),(8,'#0b082b','#0b082b',14),(6,'#5e52ca' if not i else '#bc1757','#180932',5),(1,'#120c39','#0b082b',9),(0,'#ffffff' if not i else 'url(#bevel)','url(#ice)' if not i else 'url(#fire)',2)]:
            body+=f'<use xlink:href="#{k}" transform="translate(0 {n})" stroke="{stroke}" stroke-width="{width}" fill="{fill}" stroke-linejoin="bevel"/>'
        body+='</g>'
    if not stacked:
        body+=f'''<g transform="translate({points[0][0]-17} 37) skewX(-15)" fill="url(#ice)"><path d="M-100 0H0V16H-69Z M-77 27H0V43H-47Z M-54 54H0V70H-23Z"/></g><g transform="translate({points[1][0]+v+14} 37) skewX(-15)" fill="url(#fire)"><path d="M0 0H91L65 16H0Z M-28 27H68L41 43H-28Z M-28 54H45L19 70H-28Z"/></g>'''
    for i,xx,yy,scale in [(0,55,0,.92),(1,v-61,0,.65),(1,72,98,.55),(0,w-93,94,.5)]:
        x,y,_=points[i]
        body+=f'<use xlink:href="#spark" transform="translate({x+xx} {y+yy}) scale({scale})"/>'
    return body+'</svg>'
(out/'logo.svg').write_text(logo())
(out/'compact.svg').write_text(logo(True))
