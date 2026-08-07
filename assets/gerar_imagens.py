"""Script auxiliar (uso único) para gerar favicon.ico e og-image.png
a partir da paleta 'Sunset Haven' / padrao Feirinha do Cupomzin Shopee.
Pode ser apagado apos a geracao; nao e usado pelo site em producao.
"""
from PIL import Image, ImageDraw, ImageFont

TERRACOTA = (224, 122, 95)
PESSEGO = (242, 196, 164)
SALVIA = (141, 170, 141)
CREME = (234, 219, 200)
OFF_WHITE = (251, 246, 239)
FUNDO = (244, 238, 230)
MARINHO = (61, 90, 109)

FONT_DIR = "C:/Windows/Fonts/"


def font(name, size):
    return ImageFont.truetype(FONT_DIR + name, size)


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def draw_bag(img, cx, cy, scale=1.0, bag_color=TERRACOTA, inner_color=OFF_WHITE):
    draw = ImageDraw.Draw(img)
    w, h = 92 * scale, 76 * scale
    box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    rounded(draw, box, radius=18 * scale, fill=bag_color)

    handle_w, handle_h = 56 * scale, 34 * scale
    hx0 = cx - handle_w / 2
    hy0 = cy - h / 2 - handle_h + 10 * scale
    hx1 = cx + handle_w / 2
    hy1 = cy - h / 2 + 10 * scale
    draw.arc((hx0, hy0, hx1, hy1), start=180, end=360, fill=bag_color, width=int(9 * scale))

    dot_r = 5 * scale
    gap = 18 * scale
    for dx in (-gap / 2, gap / 2):
        draw.ellipse((cx + dx - dot_r, cy - dot_r, cx + dx + dot_r, cy + dot_r), fill=inner_color)


def make_favicon():
    sizes = [16, 32, 48, 64]
    imgs = []
    for s in sizes:
        img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        draw.ellipse((0, 0, s, s), fill=SALVIA)
        draw_bag(img, s / 2, s / 2 + s * 0.03, scale=s / 130)
        imgs.append(img)
    imgs[-1].save("assets/favicon.ico", sizes=[(s, s) for s in sizes])


def make_og_image():
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), FUNDO)
    draw = ImageDraw.Draw(img)

    # decorative circles (feirinha pattern)
    draw.ellipse((-120, -160, 260, 220), fill=PESSEGO)
    draw.ellipse((940, -140, 1320, 240), fill=PESSEGO)
    draw.ellipse((820, 380, 1220, 780), fill=(*SALVIA, 255))

    # main card
    rounded(draw, (60, 90, w - 60, h - 90), radius=48, fill=OFF_WHITE)

    # avatar bag
    draw_bag(img, 210, h / 2, scale=1.9)
    draw = ImageDraw.Draw(img)
    draw.ellipse((210 - 130, h / 2 - 130, 210 + 130, h / 2 + 130), outline=SALVIA, width=10)

    f_title = font("comicbd.ttf", 70)
    f_badge = font("arialbd.ttf", 22)
    f_sub = font("arial.ttf", 30)

    draw.text((400, 210), "cupomzin", font=f_title, fill=MARINHO)

    badge_box = (403, 300, 403 + 150, 300 + 42)
    rounded(draw, badge_box, radius=21, fill=PESSEGO)
    draw.text((432, 310), "SHOPEE", font=f_badge, fill=MARINHO)

    draw.text((400, 370), "cupons e achadinhos da Shopee,", font=f_sub, fill=(107, 97, 87))
    draw.text((400, 410), "todo dia", font=f_sub, fill=(107, 97, 87))

    img.save("assets/og-image.png")


if __name__ == "__main__":
    make_favicon()
    make_og_image()
    print("ok")
