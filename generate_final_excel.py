# -*- coding: utf-8 -*-
import os
import sys
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
import csv
from generate_products_excel import products

product_mapping = [
    ('BSA-1001', 'کرم پودر دو سه', ['BSA-1001-main.jpg', 'BSA-1001-gallery-1.jpg']),
    ('BSA-1002', 'تینت لب اسنس', ['BSA-1002-main.jpg']),
    ('BSA-1003', 'رژ لب مایع کویدن', ['BSA-1003-main.jpg', 'BSA-1003-gallery-1.jpg', 'BSA-1003-gallery-2.jpg']),
    ('BSA-1004', 'برق لب دوقلو', ['BSA-1004-main.jpg', 'BSA-1004-gallery-1.jpg']),
    ('BSA-1005', 'ژل ابرو مورلی', ['BSA-1005-main.jpg', 'BSA-1005-gallery-1.jpg', 'BSA-1005-gallery-2.jpg']),
    ('BSA-1006', 'صابون ابرو مورلی', ['BSA-1006-main.jpg']),
    ('BSA-1007', 'اسپری فیکس مک', ['BSA-1007-main.jpg', 'BSA-1007-gallery-1.jpg', 'BSA-1007-gallery-2.jpg']),
    ('BSA-1008', 'مام نیوا Pearl & Beauty', ['BSA-1008-main.jpg']),
    ('BSA-1009', 'مام نیوا مردانه Silver Protect', ['BSA-1009-main.jpg']),
    ('BSA-1010', 'مام نیوا مردانه Black & White', ['BSA-1010-main.jpg']),
    ('BSA-1011', 'آبرسان انار', ['BSA-1011-main.jpg']),
    ('BSA-1012', 'آبرسان هیالورونیک اسید', ['BSA-1012-main.jpg']),
    ('BSA-1013', 'آبرسان ویتامین C', ['BSA-1013-main.jpg']),
    ('BSA-1014', 'ماسک وایت ترافل بایوآکوا', ['BSA-1014-main.jpg']),
    ('BSA-1015', 'ماسک ویتامین C بایوآکوا', ['BSA-1015-main.jpg']),
    ('BSA-1016', 'ماسک چای سبز بایوآکوا', ['BSA-1016-main.jpg']),
    ('BSA-1017', 'ماسک حلزون بایوآکوا', ['BSA-1017-main.jpg']),
    ('BSA-1018', 'ماسک اسطوخودوس بایوآکوا', ['BSA-1018-main.jpg']),
    ('BSA-1019', 'خط لب پیچی دراگون', ['BSA-1019-main.jpg', 'BSA-1019-gallery-1.jpg']),
    ('BSA-1020', 'تراش دوقلو دراگون', ['BSA-1020-main.jpg', 'BSA-1020-gallery-1.jpg']),
    ('BSA-1021', 'رژ مدادی ویولت میکاپ', ['BSA-1021-main.jpg', 'BSA-1021-gallery-1.jpg', 'BSA-1021-gallery-2.jpg']),
    ('BSA-1022', 'کانسیلر ارت اسکین', ['BSA-1022-main.jpg']),
    ('BSA-1023', 'کوکتل پدیکور ۷۰ گرم', ['BSA-1023-main.jpg']),
    ('BSA-1024', 'ادکلن خودکاری لجند', ['BSA-1024-main.jpg']),
    ('BSA-1025', 'رژ مایع ایگودو', ['BSA-1025-main.jpg', 'BSA-1025-gallery-1.jpg', 'BSA-1025-gallery-2.jpg', 'BSA-1025-gallery-3.jpg']),
    ('BSA-1026', 'رژ مدادی فلورمار', ['BSA-1026-main.jpg', 'BSA-1026-gallery-1.jpg', 'BSA-1026-gallery-2.jpg', 'BSA-1026-gallery-3.jpg']),
    ('BSA-1027', 'کره بدن یارا', ['BSA-1027-main.jpg']),
    ('BSA-1028', 'دستمال مرطوب ۴۲ برگ', ['BSA-1028-main.jpg', 'BSA-1028-gallery-1.jpg', 'BSA-1028-gallery-2.jpg', 'BSA-1028-gallery-3.jpg']),
    ('BSA-1029', 'ریمل در بنفش ماسکارا', ['BSA-1029-main.jpg', 'BSA-1029-gallery-1.jpg', 'BSA-1029-gallery-2.jpg']),
    ('BSA-1030', 'ریمل ابرو استیلادر', ['BSA-1030-main.jpg', 'BSA-1030-gallery-1.jpg', 'BSA-1030-gallery-2.jpg']),
    ('BSA-1031', 'پودر فیکس مک', ['BSA-1031-main.jpg', 'BSA-1031-gallery-1.jpg', 'BSA-1031-gallery-2.jpg', 'BSA-1031-gallery-3.jpg', 'BSA-1031-gallery-4.jpg']),
    ('BSA-1032', 'وازلین لب', ['BSA-1032-main.jpg', 'BSA-1032-gallery-1.jpg']),
    ('BSA-1033', 'رژ مکهای', ['BSA-1033-main.jpg', 'BSA-1033-gallery-1.jpg', 'BSA-1033-gallery-2.jpg']),
    ('BSA-1034', 'بیگودی فومی مو', ['BSA-1034-main.jpg', 'BSA-1034-gallery-1.jpg', 'BSA-1034-gallery-2.jpg']),
    ('BSA-1035', 'پد کانسیلر ۴ عددی', ['BSA-1035-main.jpg', 'BSA-1035-gallery-1.jpg', 'BSA-1035-gallery-2.jpg']),
    ('BSA-1036', 'تیغ ابرو', ['BSA-1036-main.jpg']),
    ('BSA-1037', 'مداد مشکی چشم', ['BSA-1037-main.jpg', 'BSA-1037-gallery-1.jpg']),
    ('BSA-1038', 'بالم لب فانتزی طرح گربه', ['BSA-1038-main.jpg', 'BSA-1038-gallery-1.jpg', 'BSA-1038-gallery-2.jpg']),
]

product_images_dict = {sku: imgs for sku, name, imgs in product_mapping}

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

img_fill = PatternFill(start_color="F0FDF4", end_color="F0FDF4", fill_type="solid")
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

wb.save("products_ailar_with_images.xlsx")
print("Successfully generated products_ailar_with_images.xlsx")

try:
    wb.save("products_ailar_ready_to_upload.xlsx")
    print("Successfully updated products_ailar_ready_to_upload.xlsx")
except Exception as e:
    print(f"Note on products_ailar_ready_to_upload.xlsx: {e}")

try:
    wb.save("products_ailar_beauty.xlsx")
    print("Successfully updated products_ailar_beauty.xlsx")
except Exception as e:
    print(f"Note on products_ailar_beauty.xlsx: {e}")

# Export CSVs
csv_files = [
    'products_ailar_with_images.csv',
    'products_ailar_ready_to_upload.csv',
    'products_ailar_beauty.csv'
]
header_titles = [h[0] for h in headers]

for csv_file in csv_files:
    try:
        with open(csv_file, 'w', encoding='utf-8-sig', newline='') as f:
            writer = csv.writer(f)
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
        print(f"Successfully generated {csv_file}")
    except Exception as e:
        print(f"Error saving {csv_file}: {e}")
