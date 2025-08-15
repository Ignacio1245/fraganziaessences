# generate_products.py
# Python 3 required.
# Usage:
# 1) Create 'mujeres.txt', 'hombres.txt', 'arabes.txt' in the same folder, one product per line.
#    Each line: MARCA[TAB]NOMBRE  (or MARCA<espacio>NOMBRE)
# 2) Run: python3 generate_products.py
# It will create products/products.json and placeholder images in images/...

import json, os, re
from pathlib import Path
try:
    from PIL import Image, ImageDraw, ImageFont # type: ignore
except:
    Image = None

def parse_file(path):
    items=[]
    with open(path, encoding='utf-8') as f:
        for ln in f:
            ln = ln.strip()
            if not ln: continue
            if '\t' in ln:
                brand,name = ln.split('\t',1)
            else:
                parts = ln.split(None,1)
                brand = parts[0] if parts else ''
                name = parts[1] if len(parts)>1 else ''
            brand = brand.strip()
            name = name.strip()
            is_tester = 'tester' in name.lower()
            items.append((brand,name,is_tester))
    return items

def make_placeholder(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    if Image is None:
        # can't create image; just touch file
        path.parent.mkdir(parents=True, exist_ok=True)
        Path(path).write_text(text[:100], encoding='utf-8')
        return
    img = Image.new('RGB',(800,800),(18,18,20))
    d = ImageDraw.Draw(img)
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 36)
    except:
        f = ImageFont.load_default()
    w,h = d.textsize(text,font=f)
    d.text(((800-w)/2,(800-h)/2), text,font=f,fill=(210,200,180))
    img.save(path,quality=85)

def build_products(txtfile, category, start_index=1):
    raw = parse_file(txtfile)
    products=[]
    i = start_index
    for brand,name,is_tester in raw:
        id_ = f"{category[0]}{str(i).zfill(3)}"
        image_path = f"images/{category}/{id_}.jpg"
        product = {
            "id": id_,
            "category": category,
            "brand": brand,
            "name": name,
            "is_tester": is_tester,
            "price": None,
            "currency": "",
            "image": image_path
        }
        products.append(product)
        # create placeholder image if not exists
        imgp = Path(image_path)
        if not imgp.exists():
            make_placeholder(imgp, f"{brand}\n{id_}")
        i += 1
    return products

def main():
    base = Path('.')
    prod_dir = base / 'products'
    prod_dir.mkdir(exist_ok=True)
    mujeres_file = base / 'mujeres.txt'
    hombres_file = base / 'hombres.txt'
    arabes_file = base / 'arabes.txt'
    all_products = []
    start = 1
    if mujeres_file.exists():
        p = build_products(mujeres_file, 'mujeres', start)
        all_products += p
        start += len(p)
    if hombres_file.exists():
        p = build_products(hombres_file, 'hombres', start)
        all_products += p
        start += len(p)
    if arabes_file.exists():
        p = build_products(arabes_file, 'arabes', start)
        all_products += p
    with open(prod_dir / 'products.json','w',encoding='utf-8') as f:
        json.dump(all_products, f, ensure_ascii=False, indent=2)
    print("products/products.json creado con", len(all_products), "productos.")

if __name__=='__main__':
    main()
