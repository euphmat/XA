# 窓の枠、選択中の枠、区切りの飾り（SVG）を assets/ に出力する。金の細い罫線と、若葉の飾り
GOLD, PALE, DIM = '#d9b56e', '#fbe7b4', '#8f713c'
def corner(s=1.0, glow=False):
    """左上の角。蔓が枠の線から巻き上がり、角に小さな菱形を置く"""
    leaf = lambda x, y, r, k=1: f'<path transform="translate({x} {y}) rotate({r}) scale({k})" d="M0 0C3-4.6 9-5.4 14-1.2 9 2.6 3.4 3 0 0Z" fill="url(#g)"/><path transform="translate({x} {y}) rotate({r}) scale({k})" d="M1 0C5-1.6 9-1.8 12.6-1.2" stroke="#4a3818" stroke-width=".7" fill="none"/>'
    return (f'<path d="M10 40V21C10 14 14 10 21 10H40" stroke="{DIM}" stroke-width="1" fill="none"/>'
            f'<path d="M4 40V17L17 4H40" stroke="url(#g)" stroke-width="2" fill="none"/>'
            f'<path d="M13 13C20 13 25 17 25 22 25 26 21.5 27.4 19.6 25.4 18 23.6 19.6 21.4 21.4 22M13 13C13 20 17 25 22 25" stroke="{GOLD}" stroke-width="1.3" fill="none"/>'
            + leaf(17, 10.6, -4, .92) + leaf(10.6, 17, 94, .92) + leaf(25, 21, 62, .55) + leaf(21, 25, 28, .55) +
            f'<path d="M9 2.6 15.4 9 9 15.4 2.6 9Z" fill="{"#fff3cf" if glow else "#1c2a22"}" stroke="url(#g)" stroke-width="1.8"/><path d="M9 5.8 12.2 9 9 12.2 5.8 9Z" fill="{PALE if not glow else GOLD}"/>')
def frame(glow=False):
    c = corner(glow=glow); n = 120
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{n}" height="{n}" viewBox="0 0 {n} {n}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{PALE}"/><stop offset=".5" stop-color="{GOLD}"/><stop offset="1" stop-color="{DIM}"/></linearGradient><g id="c">{c}</g></defs>'
            f'<path d="M40 4H80M40 116H80M4 40V80M116 40V80" stroke="{PALE if glow else GOLD}" stroke-width="2"/><path d="M40 10H80M40 110H80M10 40V80M110 40V80" stroke="{DIM}" stroke-width="1"/>'
            f'<use href="#c"/><use href="#c" transform="matrix(-1 0 0 1 {n} 0)"/><use href="#c" transform="matrix(1 0 0 -1 0 {n})"/><use href="#c" transform="matrix(-1 0 0 -1 {n} {n})"/></svg>')
def crest():
    """情報欄の上端の中央に置く飾り"""
    half = '<path d="M0 0C-16 0-22-9-34-9-42-9-45-2-40 1-36 3-33-1-36-3" stroke="#d9b56e" stroke-width="1.6" fill="none"/><path d="M-12-1.6C-15-8-22-10-27-8-24-3-18-1-12-1.6Z" fill="url(#g)"/><path d="M-20 3C-25 9-34 10-40 6-34 2-26 1-20 3Z" fill="url(#g)"/><path d="M-44 0H-150" stroke="url(#f)" stroke-width="1.4"/>'
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="32" viewBox="-160 -16 320 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7b4"/><stop offset="1" stop-color="#a27d3e"/></linearGradient><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="-44" y1="0" x2="-150" y2="0"><stop offset="0" stop-color="#d9b56e"/><stop offset="1" stop-color="#d9b56e" stop-opacity="0"/></linearGradient></defs>'
            f'<g>{half}</g><g transform="scale(-1 1)">{half}</g><path d="M0-13 9 0 0 13-9 0Z" fill="#1c2a22" stroke="url(#g)" stroke-width="2"/><path d="M0-6.5 4.4 0 0 6.5-4.4 0Z" fill="#fbe7b4"/></svg>')
for name, s in (('frame', frame()), ('frame_on', frame(True)), ('crest', crest())): open(f'../../assets/{name}.svg', 'w').write(s)
