# -*- coding: utf-8 -*-
import os
import re
import sys
import shutil
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

source_dir = r'D:\ailar'
target_public_dir = r'D:\Project\Monetary\Ailar\beauty-shop\client\public\uploads\products'

os.makedirs(target_public_dir, exist_ok=True)

all_files = os.listdir(source_dir)
def get_num(fname):
    m = re.search(r'photo_(\d+)_', fname)
    return int(m.group(1)) if m else -1

all_photos = [f for f in all_files if f.lower().endswith('.jpg') and get_num(f) != -1]
all_photos.sort(key=get_num)

product_mapping = [
    ('BSA-1001', 'کرم پودر دو سه', [2, 1]), # Photo 2 is Doucce (Main), Photo 1 is Gabrini (Gallery)
    ('BSA-1002', 'تینت لب اسنس', [3]),
    ('BSA-1003', 'رژ لب مایع کویدن', [4, 5, 6]),
    ('BSA-1004', 'برق لب دوقلو', [7, 8]),
    ('BSA-1005', 'ژل ابرو مورلی', [9, 10, 11]),
    ('BSA-1006', 'صابون ابرو مورلی', [12]),
    ('BSA-1007', 'اسپری فیکس مک', [13, 14, 15]),
    ('BSA-1008', 'مام نیوا Pearl & Beauty', [16]),
    ('BSA-1009', 'مام نیوا مردانه Silver Protect', [17]),
    ('BSA-1010', 'مام نیوا مردانه Black & White', [18]),
    ('BSA-1011', 'آبرسان انار', [19]),
    ('BSA-1012', 'آبرسان هیالورونیک اسید', [20]),
    ('BSA-1013', 'آبرسان ویتامین C', [21]),
    ('BSA-1014', 'ماسک وایت ترافل بایوآکوا', [22]),
    ('BSA-1015', 'ماسک ویتامین C بایوآکوا', [23]),
    ('BSA-1016', 'ماسک چای سبز بایوآکوا', [24]),
    ('BSA-1017', 'ماسک حلزون بایوآکوا', [25]),
    ('BSA-1018', 'ماسک اسطوخودوس بایوآکوا', [26]),
    ('BSA-1019', 'خط لب پیچی دراگون', [27, 28]),
    ('BSA-1020', 'تراش دوقلو دراگون', [29, 30]),
    ('BSA-1021', 'رژ مدادی ویولت میکاپ', [31, 32, 33]),
    ('BSA-1022', 'کانسیلر ارت اسکین', [34]),
    ('BSA-1023', 'کوکتل پدیکور ۷۰ گرم', [35]),
    ('BSA-1024', 'ادکلن خودکاری لجند', [36]),
    ('BSA-1025', 'رژ مایع ایگودو', [37, 38, 39, 40]),
    ('BSA-1026', 'رژ مدادی فلورمار', [41, 42, 43, 44]),
    ('BSA-1027', 'کره بدن یارا', [45]),
    ('BSA-1028', 'دستمال مرطوب ۴۲ برگ', [46, 47, 48, 49]),
    ('BSA-1029', 'ریمل در بنفش ماسکارا', [50, 51, 52]),
    ('BSA-1030', 'ریمل ابرو استیلادر', [53, 54, 55]),
    ('BSA-1031', 'پودر فیکس مک', [56, 57, 58, 59, 60]),
    ('BSA-1032', 'وازلین لب', [61, 62]),
    ('BSA-1033', 'رژ مکهای', [63, 64, 65]),
    ('BSA-1034', 'بیگودی فومی مو', [66, 67, 68]),
    ('BSA-1035', 'پد کانسیلر ۴ عددی', [69, 70, 71]),
    ('BSA-1036', 'تیغ ابرو', [72]),
    ('BSA-1037', 'مداد مشکی چشم', [73, 74]),
    ('BSA-1038', 'بالم لب فانتزی طرح گربه', [75, 76, 77]),
]

num_to_file = {get_num(f): f for f in all_photos}

rename_ops = []
product_images_dict = {}

for sku, name, photo_nums in product_mapping:
    imgs = []
    for idx, p_num in enumerate(photo_nums):
        orig_file = num_to_file[p_num]
        if idx == 0:
            new_file = f'{sku}-main.jpg'
        else:
            new_file = f'{sku}-gallery-{idx}.jpg'
        imgs.append(new_file)
        rename_ops.append((orig_file, new_file, sku, name, idx))
    product_images_dict[sku] = imgs

print(f"Total files to rename: {len(rename_ops)}")

# Phase 1: Rename to temp names in D:\ailar
for orig_file, new_file, sku, name, idx in rename_ops:
    orig_path = os.path.join(source_dir, orig_file)
    temp_path = os.path.join(source_dir, f"__tmp__{new_file}")
    if os.path.exists(orig_path):
        os.rename(orig_path, temp_path)

# Phase 2: Rename from temp names to final names
for orig_file, new_file, sku, name, idx in rename_ops:
    temp_path = os.path.join(source_dir, f"__tmp__{new_file}")
    final_path = os.path.join(source_dir, new_file)
    if os.path.exists(temp_path):
        os.rename(temp_path, final_path)

print("Files successfully renamed in D:\\ailar!")

# Phase 3: Copy to client/public/uploads/products
copied_count = 0
for orig_file, new_file, sku, name, idx in rename_ops:
    src = os.path.join(source_dir, new_file)
    dst = os.path.join(target_public_dir, new_file)
    if os.path.exists(src):
        shutil.copy2(src, dst)
        copied_count += 1

print(f"Copied {copied_count} photos to {target_public_dir}")

# Phase 4: Update Excel file
from generate_products_excel import products

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "لیست محصولات فروشگاه آیلار"
ws.views.sheetView[0].rightToLeft = True

headers = [
    ("نام محصول (فارسی)*", 35),
    ("نام انگلیسی", 28),
    ("شناسه یکتا (اسلاگ)", 28),
    ("دسته‌بندی", 20),
    ("اسلاگ دسته‌بندی", 18),
    ("برند", 18),
    ("قیمت اصلی (تومان)*", 20),
    ("قیمت حراج (تومان)", 20),
    ("موجودی انبار", 16),
    ("کد کالا (SKU)", 18),
    ("تنوع / کد رنگ / مدل", 25),
    ("عکس اصلی (Main Image)", 25),
    ("عکس گالری ۱", 22),
    ("عکس گالری ۲", 22),
    ("عکس گالری ۳", 22),
    ("عکس گالری ۴", 22),
    ("عکس گالری ۵", 22),
    ("آدرس تصویر", 40),
    ("ویژگی‌های کلیدی", 45),
    ("توضیحات", 50),
    ("شگفت‌انگیز (بله/خیر)", 18),
    ("پرفروش (بله/خیر)", 18),
    ("ویژه (بله/خیر)", 18),
]

header_fill = PatternFill(start_color="4A154B", end_color="4A154B", fill_type="solid")
header_font = Font(name="Tahoma", size=11, bold=True, color="FFFFFF")
header_align = Alignment(horizontal="center", vertical="center", wrap_text=True)

thin_border_side = Side(border_style="thin", color="D0D5DD")
cell_border = Border(top=thin_border_side, bottom=thin_border_side, left=thin_border_side, right=thin_border_side)

zebra_fill = PatternFill(start_color="FAF5FA", end_color="FAF5FA", fill_type="solid")
white_fill = PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid")

img_fill = PatternFill(start_color="F0FDF4", end_color="F0FDF4", fill_type="solid") # soft green for filled images
empty_field_fill = PatternFill(start_color="FFFBEB", end_color="FFFBEB", fill_type="solid")

sku_font = Font(name="Segoe UI", size=10, bold=True, color="4A154B")
normal_font = Font(name="Tahoma", size=10, color="1F2937")
slug_font = Font(name="Segoe UI", size=9.5, color="4B5563")
price_font = Font(name="Segoe UI", size=10.5, bold=True, color="065F46")
stock_font = Font(name="Segoe UI", size=10, bold=True, color="1E40AF")
img_font = Font(name="Segoe UI", size=9.5, color="15803D")

ws.row_dimensions[1].height = 36

for col_idx, (header_text, width) in enumerate(headers, 1):
    cell = ws.cell(row=1, column=col_idx, value=header_text)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = header_align
    cell.border = cell_border
    col_letter = get_column_letter(col_idx)
    ws.column_dimensions[col_letter].width = width

category_slug_map = {
    "محصولات آرایشی": "arayesh",
    "مراقبت از پوست": "skin-care",
    "بهداشت فردی": "personal-care",
    "بهداشت و مراقبت بدن": "body-care",
    "مراقبت از بدن": "body-care",
    "عطر و ادکلن": "perfume",
    "ابزار آرایشی": "makeup-tools",
    "ابزار و مراقبت مو": "hair-care",
}

for row_idx, prd in enumerate(products, 2):
    fill = zebra_fill if row_idx % 2 == 0 else white_fill
    ws.row_dimensions[row_idx].height = 28

    sku = prd["sku"]
    cat_slug = category_slug_map.get(prd["category"], "arayesh")
    name_en = prd["slug"].replace("-", " ").title()

    assigned_imgs = product_images_dict.get(sku, [])
    main_img = assigned_imgs[0] if len(assigned_imgs) > 0 else ""
    gal_1 = assigned_imgs[1] if len(assigned_imgs) > 1 else ""
    gal_2 = assigned_imgs[2] if len(assigned_imgs) > 2 else ""
    gal_3 = assigned_imgs[3] if len(assigned_imgs) > 3 else ""
    gal_4 = assigned_imgs[4] if len(assigned_imgs) > 4 else ""
    gal_5 = assigned_imgs[5] if len(assigned_imgs) > 5 else ""

    # relative path list for rawImages
    rel_urls = [f"/uploads/products/{img}" for img in assigned_imgs]
    raw_images_str = ", ".join(rel_urls)

    cells_data = [
        (prd["name"], normal_font, Alignment(horizontal="right", vertical="center"), fill, None),
        (name_en, slug_font, Alignment(horizontal="left", vertical="center"), fill, None),
        (prd["slug"], slug_font, Alignment(horizontal="left", vertical="center"), fill, None),
        (prd["category"], normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (cat_slug, slug_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (prd["brand"], normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (prd["price"], price_font, Alignment(horizontal="center", vertical="center"), fill, "#,##0"),
        (0, normal_font, Alignment(horizontal="center", vertical="center"), fill, "#,##0"),
        (prd["stock"], stock_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (sku, sku_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (prd["variant"], normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
        (main_img, img_font if main_img else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if main_img else empty_field_fill, None),
        (gal_1, img_font if gal_1 else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if gal_1 else empty_field_fill, None),
        (gal_2, img_font if gal_2 else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if gal_2 else empty_field_fill, None),
        (gal_3, img_font if gal_3 else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if gal_3 else empty_field_fill, None),
        (gal_4, img_font if gal_4 else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if gal_4 else empty_field_fill, None),
        (gal_5, img_font if gal_5 else normal_font, Alignment(horizontal="center", vertical="center"), img_fill if gal_5 else empty_field_fill, None),
        (raw_images_str, slug_font, Alignment(horizontal="left", vertical="center"), img_fill if raw_images_str else empty_field_fill, None),
        (prd["features"], normal_font, Alignment(horizontal="right", vertical="center", wrap_text=True), fill, None),
        (prd["description"], normal_font, Alignment(horizontal="right", vertical="center", wrap_text=True), fill, None),
        ("خیر", normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
        ("بله", normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
        ("بله", normal_font, Alignment(horizontal="center", vertical="center"), fill, None),
    ]

    for col_idx, (val, fnt, aln, fl, num_fmt) in enumerate(cells_data, 1):
        c = ws.cell(row=row_idx, column=col_idx, value=val)
        c.font = fnt
        c.alignment = aln
        c.fill = fl
        c.border = cell_border
        if num_fmt:
            c.number_format = num_fmt

wb.save("products_ailar_ready_to_upload.xlsx")
print("Saved products_ailar_ready_to_upload.xlsx with full image links!")

# Phase 5: Export CSV
import csv
with open('products_ailar_ready_to_upload.csv', 'w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f)
    header_titles = [h[0] for h in headers]
    writer.writerow(header_titles)
    for p in products:
        sku = p["sku"]
        cat_slug = category_slug_map.get(p["category"], "arayesh")
        name_en = p["slug"].replace("-", " ").title()
        assigned_imgs = product_images_dict.get(sku, [])
        main_img = assigned_imgs[0] if len(assigned_imgs) > 0 else ""
        gal_1 = assigned_imgs[1] if len(assigned_imgs) > 1 else ""
        gal_2 = assigned_imgs[2] if len(assigned_imgs) > 2 else ""
        gal_3 = assigned_imgs[3] if len(assigned_imgs) > 3 else ""
        gal_4 = assigned_imgs[4] if len(assigned_imgs) > 4 else ""
        gal_5 = assigned_imgs[5] if len(assigned_imgs) > 5 else ""
        rel_urls = [f"/uploads/products/{img}" for img in assigned_imgs]
        raw_images_str = ", ".join(rel_urls)

        writer.writerow([
            p['name'], name_en, p['slug'], p['category'], cat_slug, p['brand'],
            p['price'], 0, p['stock'], sku, p['variant'],
            main_img, gal_1, gal_2, gal_3, gal_4, gal_5, raw_images_str,
            p['features'], p['description'], 'خیر', 'بله', 'بله'
        ])
print("Saved products_ailar_ready_to_upload.csv with full image links!")
