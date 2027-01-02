"""Vẽ các bản thiết kế dùng trong dữ liệu demo. Chạy: python3 ve.py (cần playwright và Chromium)."""
import asyncio, math, pathlib
from playwright.async_api import async_playwright

W, H = 1600, 1130
INK, THIN, WOOD, SOFT, RED, BLUE = '#222', '#777', '#ead9bd', '#f4f1ea', '#c0392b', '#1f5f99'


class Sheet:
    """Một tờ bản vẽ: tọa độ nhập theo mm thực tế, tự đổi sang điểm ảnh."""
    def __init__(self, title, project, version, ox, oy, k):
        self.k, self.ox, self.oy, self.out = k, ox, oy, []
        self.head = (title, project, version)

    def x(self, v): return self.ox + v * self.k
    def y(self, v): return self.oy + v * self.k

    def rect(self, x, y, w, h, fill='none', sw=1.6, stroke=INK, dash=''):
        self.out.append(f'<rect x="{self.x(x):.1f}" y="{self.y(y):.1f}" width="{w*self.k:.1f}" height="{h*self.k:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-dasharray="{dash}"/>')

    def line(self, a, b, c, d, sw=1.2, stroke=INK, dash=''):
        self.out.append(f'<line x1="{self.x(a):.1f}" y1="{self.y(b):.1f}" x2="{self.x(c):.1f}" y2="{self.y(d):.1f}" stroke="{stroke}" stroke-width="{sw}" stroke-dasharray="{dash}"/>')

    def circle(self, x, y, r, fill='none', stroke=INK):
        self.out.append(f'<circle cx="{self.x(x):.1f}" cy="{self.y(y):.1f}" r="{r*self.k:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="1.4"/>')

    def text(self, x, y, s, size=17, color=INK, weight=400, anchor='middle', rot=0):
        px, py = self.x(x), self.y(y)
        self.out.append(f'<text x="{px:.1f}" y="{py:.1f}" font-size="{size}" fill="{color}" font-weight="{weight}" text-anchor="{anchor}" dominant-baseline="middle" transform="rotate({rot} {px:.1f} {py:.1f})">{s}</text>')

    def dim(self, a, b, c, d, label=None):
        """Đường kích thước ngang hoặc dọc, ghi số mm."""
        self.line(a, b, c, d, 1, THIN)
        t = 7 / self.k
        for px, py in ((a, b), (c, d)):
            self.line(px - t, py + t, px + t, py - t, 1.6)
        label = label or f'{round(math.hypot(c - a, d - b)):,}'.replace(',', '.')
        if b == d: self.text((a + c) / 2, b - 13 / self.k, label, 15)
        else: self.text(a - 13 / self.k, (b + d) / 2, label, 15, rot=-90)

    def door(self, x, y, w, sx, sy, vertical=False):
        """Cửa mở: khoét tường rồi vẽ cánh và cung mở."""
        if vertical: self.rect(x - 110, y, 220, w, '#fff', 0, '#fff')
        else: self.rect(x, y - 110, w, 220, '#fff', 0, '#fff')
        if vertical:
            self.line(x, y, x + sx * w, y, 1.4)
            a, b = (x + sx * w, y), (x, y + w)
            flag = 1 if sx > 0 else 0
        else:
            self.line(x, y, x, y + sy * w, 1.4)
            a, b = (x, y + sy * w), (x + w, y)
            flag = 0 if sy > 0 else 1
        r = w * self.k
        self.out.append(f'<path d="M{self.x(a[0]):.1f} {self.y(a[1]):.1f} A{r:.1f} {r:.1f} 0 0 {flag} {self.x(b[0]):.1f} {self.y(b[1]):.1f}" fill="none" stroke="{THIN}" stroke-width="1" stroke-dasharray="5 4"/>')

    def note(self, x, y, s, color=RED):
        """Ghi chú chỗ đã đổi so với bản trước."""
        w = len(s) * 8.6 + 24
        px, py = self.x(x), self.y(y)
        self.out.append(f'<rect x="{px-w/2:.0f}" y="{py-17:.0f}" width="{w:.0f}" height="34" rx="4" fill="#fff" stroke="{color}" stroke-width="1.6"/>')
        self.text(x, y, s, 16, color, 600)

    def svg(self):
        title, project, version = self.head
        cells = [(60, 560, 'Công trình', project), (620, 440, 'Tên bản vẽ', title), (1060, 180, 'Kích thước', 'mm'), (1240, 140, 'Phiên bản', version), (1380, 160, 'Đơn vị', 'HouseF')]
        frame = '<rect x="30" y="30" width="1540" height="1070" fill="#fff" stroke="#222" stroke-width="2.5"/><line x1="30" y1="1010" x2="1570" y2="1010" stroke="#222" stroke-width="2"/>'
        for x, _, label, value in cells:
            frame += f'<text x="{x}" y="1034" font-size="13" fill="#777">{label}</text><text x="{x}" y="1068" font-size="20" font-weight="600" fill="#222">{value}</text>'
            if x > 60: frame += f'<line x1="{x-16}" y1="1010" x2="{x-16}" y2="1100" stroke="#222"/>'
        return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="Arial, Liberation Sans, sans-serif">{frame}{"".join(self.out)}</svg>'


def bed(s, x, y, w, l, head='top'):
    s.rect(x, y, w, l, SOFT)
    py = y + 90 if head == 'top' else y + l - 490
    n = 2 if w > 1400 else 1
    pw = (w - 120 * (n + 1)) / n
    for i in range(n): s.rect(x + 120 + i * (pw + 120), py, pw, 400, '#fff', 1.2)
    fold = y + 700 if head == 'top' else y + l - 700
    s.line(x, fold, x + w, fold, 1)


def wardrobe(s, x, y, w, d):
    s.rect(x, y, w, d, WOOD)
    if w > d: s.line(x, y + d / 2, x + w, y + d / 2, 1, THIN, '6 4')
    else: s.line(x + w / 2, y, x + w / 2, y + d, 1, THIN, '6 4')


def mat_bang_1508(version):
    s = Sheet('Mặt bằng bố trí nội thất', 'Căn hộ 1508, chung cư Hồng Hà (74 m²)', version, 260, 175, 0.104)
    v2 = version != 'v1'
    v3 = version == 'v3'
    s.rect(0, 0, 10000, 7400, '#fff', 11)
    for a, b, c, d in ((3800, 0, 3800, 4000), (0, 4000, 3800, 4000), (2400, 4000, 2400, 7400), (0, 5700, 2400, 5700), (6900, 0, 6900, 3600), (6900, 3600, 10000, 3600)):
        s.line(a, b, c, d, 8)
    for x, w in ((900, 1900), (4300, 2100), (7600, 1700)):
        s.rect(x, -70, w, 140, '#fff', 1.4); s.line(x, 0, x + w, 0, 1.2)
    s.door(2800, 4000, 850, 1, -1); s.door(6900, 2650, 850, 1, 1, True)
    s.door(2400, 4300, 750, -1, 1, True); s.door(2400, 6200, 750, -1, 1, True); s.door(2700, 7400, 950, 1, -1)
    # Phòng ngủ chính
    bed(s, 1000, 150, 1800, 2000); s.rect(450, 150, 480, 420, WOOD); s.rect(2870, 150, 480, 420, WOOD)
    wardrobe(s, 100, 3300, 2400, 600)
    s.text(1900, 2650, 'PHÒNG NGỦ CHÍNH', 18, weight=600); s.text(1900, 2900, '15,2 m²', 15, THIN)
    # Phòng ngủ con: bản v2 kê giường dọc tường trong, đưa bàn học ra cửa sổ
    if v2:
        bed(s, 8700, 1300, 1200, 2000, 'bottom'); s.rect(7600, 150, 1700, 600, WOOD); s.circle(8450, 980, 210, SOFT); wardrobe(s, 7000, 100, 550, 1600)
        if not v3: s.note(8450, -420, 'Bàn học ra sát cửa sổ')
    else:
        bed(s, 7800, 120, 1200, 2000); s.rect(9350, 1900, 550, 1500, WOOD); s.circle(9130, 2650, 210, SOFT); wardrobe(s, 7000, 100, 550, 1600)
    cx = 7800 if v2 else 8100
    s.text(cx, 2250, 'PHÒNG NGỦ CON', 16, weight=600); s.text(cx, 2480, '11,2 m²', 15, THIN)
    # Phòng khách
    s.rect(3900, 500, 350, 2400, WOOD); s.rect(4050, 1000, 60, 1400, INK)
    s.rect(5950, 500, 850, 2300, SOFT); s.line(6550, 500, 6550, 2800, 1); s.rect(5050, 1150, 600, 1000, '#fff')
    s.text(5330, 3200, 'PHÒNG KHÁCH', 18, weight=600)
    # Bếp và bàn ăn
    s.rect(5600, 6780, 4200, 600, WOOD); s.rect(6100, 6880, 800, 400, '#fff'); s.rect(7900, 6880, 700, 400, '#fff')
    for cx in (8080, 8420): s.circle(cx, 7080, 120)
    s.rect(7100, 4700, 1600, 850, SOFT)
    for cx in (7350, 8050): s.rect(cx, 4330, 430, 300, '#fff'); s.rect(cx, 5620, 430, 300, '#fff')
    s.text(7700, 6400, 'BẾP VÀ PHÒNG ĂN', 18, weight=600)
    if v3:
        s.rect(3900, 6940, 1100, 400, WOOD, 1.6, RED); s.text(4450, 7140, 'Tủ giày', 14)
        s.note(4450, 6550, 'Thêm tủ giày')
    s.text(1200, 4850, 'WC 1', 17, weight=600); s.text(1200, 6550, 'WC 2', 17, weight=600)
    s.dim(0, -850, 3800, -850); s.dim(3800, -850, 6900, -850); s.dim(6900, -850, 10000, -850)
    s.dim(-500, 0, -500, 4000); s.dim(-500, 4000, -500, 7400); s.dim(5600, 7750, 9800, 7750)
    return s


def mat_dung_bep(title, project, version, width, bottom, led=False, dark=False):
    """Mặt đứng tủ bếp: sàn ở y = 2700, tủ trên có đáy cách sàn `bottom` mm."""
    s = Sheet(title, project, version, 800 - width * 0.12, 130, 0.24)
    front = '#dfe6ea' if dark else '#fbfaf7'
    s.rect(-250, 0, width + 500, 2700, '#fff', 3)
    top = 2700 - bottom - 800
    n = round(width / 600)
    w = width / n
    for i in range(n):
        s.rect(i * w, top, w, 800, front)
        s.line(i * w + (w - 60 if i % 2 == 0 else 60), top + 560, i * w + (w - 60 if i % 2 == 0 else 60), top + 740, 4, THIN)
    hood = n - 3
    s.rect(hood * w, top, w, 800, '#d9d9d9'); s.text((hood + .5) * w, top + 400, 'Hút mùi', 15)
    s.rect(0, 2700 - 850, width, 40, '#8d8d8d')
    s.rect(0, 2700 - 810, width, 710, front); s.rect(0, 2600, width, 100, '#bbb')
    for i in range(n):
        s.line(i * w, 1890, i * w, 2600, 1.4)
        if i == hood:
            for j in (1, 2): s.line(i * w, 1890 + 710 * j / 3, (i + 1) * w, 1890 + 710 * j / 3, 1.2)
            for j in range(3): s.line(i * w + 200, 1890 + 710 * j / 3 + 70, (i + 1) * w - 200, 1890 + 710 * j / 3 + 70, 4, THIN)
        else: s.line(i * w + 180, 1960, (i + 1) * w - 180, 1960, 4, THIN)
    s.text(1.5 * w, 1815 if not led else 1800, 'Chậu rửa', 14, THIN); s.text((hood + .5) * w, 1800, 'Bếp từ', 14, THIN)
    s.rect(0, top + 800, width, 1850 - top - 800, '#eef4f4' if not dark else '#333', 1)
    s.text(width / 2, (top + 800 + 1850) / 2, 'Kính cường lực ốp bếp' if not dark else 'Đá ốp bếp', 16, THIN if not dark else '#eee')
    for i in range(n): s.dim(i * w, 2950, (i + 1) * w, 2950)
    s.dim(0, 3200, width, 3200)
    s.dim(-450, top, -450, top + 800); s.dim(-450, top + 800, -450, 1850); s.dim(-450, 1850, -450, 2700)
    s.dim(-750, top + 800, -750, 2700)
    if led:
        s.rect(0, top + 805, width, 26, '#ffd54a', 1, '#d49a00')
        for i in range(n): s.line((i + .5) * w, top + 835, (i + .5) * w, top + 960, 1.2, '#d49a00', '4 4')
        s.rect(width + 60, 1480, 110, 110, '#fff'); s.text(width + 115, 1650, 'Công tắc', 14)
        s.line(width, top + 818, width + 115, top + 818, 1.4, RED, '6 4'); s.line(width + 115, top + 818, width + 115, 1480, 1.4, RED, '6 4')
        s.note(width / 2, top - 170, 'LED thanh 4000K, dài 4,2 m, âm đáy tủ trên')
    elif version == 'v2':
        s.note(width / 2, top - 170, 'Hạ đáy tủ trên từ 1.550 xuống 1.450 mm')
    return s


def tu_ao_1508():
    s = Sheet('Tủ áo phòng ngủ chính', 'Căn hộ 1508, chung cư Hồng Hà (74 m²)', 'v1', 240, 170, 0.22)
    for ox, opened in ((0, False), (3300, True)):
        s.rect(ox, 0, 2400, 2750, WOOD if opened else '#fbfaf7', 2.5)
        s.line(ox, 2670, ox + 2400, 2670); s.line(ox, 550, ox + 2400, 550)
        for i in range(1, 4): s.line(ox + 600 * i, 0, ox + 600 * i, 2670, 1.4 if not opened or i == 2 else .01)
        if opened:
            s.line(ox + 60, 700, ox + 1140, 700, 4, THIN); s.text(ox + 600, 1300, 'Treo đồ dài', 16)
            s.line(ox + 1260, 700, ox + 2340, 700, 4, THIN); s.text(ox + 1800, 1000, 'Treo áo', 16)
            for y in (1500, 1850, 2200): s.line(ox + 1200, y, ox + 2400, y)
            s.text(ox + 1800, 1680, 'Khoang gấp', 15); s.text(ox + 1800, 2030, 'Ngăn kéo', 15); s.text(ox + 1800, 2430, 'Ngăn kéo', 15); s.text(ox + 600, 280, 'Khoang chăn màn', 16)
        else:
            for i in range(4): s.line(ox + 600 * i + (540 if i % 2 == 0 else 60), 1250, ox + 600 * i + (540 if i % 2 == 0 else 60), 1650, 4, THIN)
        s.text(ox + 1200, 3350, 'MẶT CẮT TRONG' if opened else 'MẶT ĐỨNG', 18, weight=600)
        s.dim(ox, 3080, ox + 2400, 3080)
    s.dim(-300, 0, -300, 2750); s.dim(-300 + 3300, 0, 3000, 550); s.dim(3000, 550, 3000, 2670)
    return s


def mat_bang_2104():
    s = Sheet('Mặt bằng bố trí nội thất', 'Căn hộ 2104, chung cư Hồng Hà (56 m²)', 'v1', 330, 140, 0.115)
    s.rect(0, 0, 8000, 7000, '#fff', 11)
    for a, b, c, d in ((3600, 0, 3600, 3800), (0, 3800, 3600, 3800), (2200, 3800, 2200, 7000), (0, 5500, 2200, 5500)): s.line(a, b, c, d, 8)
    for x, w in ((800, 1900), (4500, 2400)): s.rect(x, -70, w, 140, '#fff', 1.4); s.line(x, 0, x + w, 0)
    s.door(2600, 3800, 850, 1, -1); s.door(2200, 4200, 750, -1, 1, True); s.door(2500, 7000, 950, 1, -1)
    bed(s, 900, 150, 1600, 2000); s.rect(380, 150, 450, 420, WOOD); s.rect(2570, 150, 450, 420, WOOD); wardrobe(s, 100, 3130, 2200, 580)
    s.text(1750, 2650, 'PHÒNG NGỦ', 18, weight=600)
    s.rect(3700, 500, 350, 2200, WOOD); s.rect(6900, 400, 850, 2300, SOFT); s.rect(5700, 1050, 600, 1000, '#fff'); s.text(5400, 3100, 'PHÒNG KHÁCH', 18, weight=600)
    s.rect(4200, 6380, 3600, 600, WOOD); s.rect(4700, 6480, 750, 400, '#fff'); s.rect(6300, 6480, 700, 400, '#fff')
    s.rect(5200, 4200, 1300, 800, SOFT); s.text(5850, 5700, 'BẾP', 18, weight=600)
    s.text(1100, 4650, 'WC', 17, weight=600); s.text(1100, 6250, 'KHO, GIẶT', 17, weight=600)
    s.dim(0, -450, 3600, -450); s.dim(3600, -450, 8000, -450); s.dim(-500, 0, -500, 3800); s.dim(-500, 3800, -500, 7000); s.dim(4200, 7350, 7800, 7350)
    return s


def mat_bang_quan():
    s = Sheet('Mặt bằng tầng 1', 'Quán cà phê Góc Phố (120 m²)', 'v1', 200, 160, 0.08)
    s.rect(0, 0, 15000, 8000, '#fff', 11)
    for a, b, c, d in ((12000, 0, 12000, 5000), (12000, 5000, 15000, 5000), (13500, 2600, 15000, 2600), (13500, 0, 13500, 5000)): s.line(a, b, c, d, 7)
    s.rect(-90, 2600, 180, 2800, '#fff', 1.4); s.text(-600, 4000, 'LỐI VÀO', 16, rot=-90)
    s.rect(8200, 600, 700, 4200, WOOD); s.rect(8200, 600, 3000, 700, WOOD); s.text(10000, 2900, 'QUẦY PHA CHẾ', 19, weight=600)
    for x in (1500, 3600, 5700):
        for y in (1300, 3900, 6500):
            s.circle(x, y, 420, SOFT)
            for dx, dy in ((-700, 0), (700, 0), (0, -700), (0, 700)): s.rect(x + dx - 180, y + dy - 180, 360, 360, '#fff', 1)
    s.rect(7600, 7200, 6800, 650, SOFT); s.text(11000, 6800, 'GHẾ BĂNG DÀI', 17, weight=600)
    for x in (8300, 10100, 11900, 13700): s.rect(x, 6350 if x not in (10100, 11900) else 6100, 600, 500, '#fff', 1)
    s.text(12750, 2500, 'KHO', 17, weight=600); s.text(14250, 1300, 'WC 1', 16); s.text(14250, 3800, 'WC 2', 16)
    s.dim(0, -500, 15000, -500); s.dim(-1100, 0, -1100, 8000); s.dim(8200, 300, 11200, 300)
    return s


P1508 = 'Căn hộ 1508, chung cư Hồng Hà (74 m²)'
SHEETS = {
    '1508-mat-bang-v1': mat_bang_1508('v1'),
    '1508-mat-bang-v2': mat_bang_1508('v2'),
    '1508-mat-bang-v3': mat_bang_1508('v3'),
    '1508-tu-bep-v1': mat_dung_bep('Mặt đứng tủ bếp', P1508, 'v1', 4200, 1550),
    '1508-tu-bep-v2': mat_dung_bep('Mặt đứng tủ bếp', P1508, 'v2', 4200, 1450),
    '1508-den-led': mat_dung_bep('Vị trí đèn LED tủ bếp', P1508, 'v1', 4200, 1450, led=True),
    '1508-tu-ao': tu_ao_1508(),
    '0906-tu-bep': mat_dung_bep('Mặt đứng tủ bếp', 'Căn hộ 0906, chung cư Mai Lâm (68 m²)', 'v1', 3600, 1500, dark=True),
    '2104-mat-bang': mat_bang_2104(),
    'quan-mat-bang': mat_bang_quan(),
}


async def main():
    here = pathlib.Path(__file__).parent
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=__import__("os").environ.get("CHROMIUM"))
        page = await browser.new_page(viewport={'width': W, 'height': H})
        for name, sheet in SHEETS.items():
            await page.set_content(f'<body style="margin:0">{sheet.svg()}</body>')
            await page.screenshot(path=here / f'{name}.png')
        await browser.close()

asyncio.run(main())
