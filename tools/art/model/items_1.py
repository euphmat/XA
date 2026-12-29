# 品物の見本。段階1〜3の剣と、最初の帽子。形と素材の組み合わせ方を示す
import math
import numpy as np
from kit3 import *
from item import shape, item, blade, grip, Clay

@shape
def sword(s, m, L=17, w=1.7, guard=4.2, curl=.6, gem=None):
    """直剣。L は刀身の長さ、w は幅の半分、guard は鍔の長さの半分、curl は鍔の反り、gem は鍔の宝石の色"""
    grip(s, -3.4, 1.8, .85, m); s.ball((0, 0, -4.2), 1.25, m.trim[1], m.trim[0], 12)
    s.tube([(-guard, 0, 2.4 + curl * 1.6), (-guard * .5, 0, 2.1), (0, 0, 2.4), (guard * .5, 0, 2.1), (guard, 0, 2.4 + curl * 1.6)], [.65, .85, 1.15, .85, .65], m.trim[1], m.trim[0], 10, 5); [s.ball((x, 0, 2.4 + curl * 1.6), .95, m.trim[1], m.trim[0], 10) for x in (-guard, guard)]
    blade(s, (0, 0, 2.6), (0, 0, 2.6 + L), w, .75, m, tip=w * 2.1); s.gem((0, -1, 1.5), .8, 1.9, gem or '#e8505a', (0, 0, 1))

@shape
def cap(s, m, brim=1., feather=None):
    """つばのある帽子"""
    c = Clay(.3, .6); c.ball((0, 0, 1.4), (5.6, 5.4, 4.8), m.main[1], mat=m.main[0], k=.5); c.ball((0, 0, -3), (9, 9, 3.6), m.main[1], cut=True); c.ball((0, -1.2, .6), (8.2 * brim, 7.6 * brim, .85), m.dark[1], mat=m.main[0], k=.5, group=2); c.ring((0, 0, 1.4), 5.5, .62, m.edge[1], mat=m.edge[0], group=3); s.clay(c)
    if feather:
        from gear_parts import edge_blade
        edge_blade(s, [(3.4, 1.4), (5.2, 6), (9.4, 10.6)], [.9, 1.7, 0], .3, m, y=-4.2, cols=(mix(feather, '#ffffff', .25), feather, mix(feather, '#3a1020', .2), feather)); s.tube([(3.4, -4.8, .4), (5.2, -4.8, 6), (8.6, -4.6, 9.8)], [.3, .25, .12], '#fff0d8', 'bone', 6)

for i, (k, L, w) in enumerate((('iron', 15, 1.6), ('fang', 16, 1.9), ('jade', 17, 1.8))): item(f'sword{i + 1}', sword, k, held=.78, L=L, w=w, gem=('#e8505a', '#f0a030', '#ff7ab0')[i])
item('cap1', cap, 'cloth', tilt=-8, pitch=22, feather='#e05a4c')
