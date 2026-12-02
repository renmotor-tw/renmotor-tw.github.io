"""RenMotor 公開商城同步：只讀取公開商品，不使用任何帳號或私有 API。"""
import gzip
import json
import os
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from unicodedata import normalize
from urllib.error import HTTPError
from urllib.parse import quote, unquote, urljoin, urlsplit
from urllib.request import Request, urlopen

BASE = "https://shop.2motor.tw"
COLLECTION = "/collections/all"
BRANCH_COLLECTIONS = {
    "新北中和店": "/collections/2motor123",
    "新北新莊店": "/collections/2motor700",
    "新北樹林店": "/collections/2motor988",
    "桃園中壢店": "/collections/2motor178",
    "新竹店": "/collections/2motor321",
    "台中旗艦店": "/collections/2motor168",
    "南台中店": "/collections/2motor999",
    "台中太平店": "/collections/2motor868",
    "台南店": "/collections/2motor666",
    "高雄店": "/collections/2motor888",
    "花蓮店": "/collections/2motor111",
}
CATEGORY_COLLECTIONS = {
    "electric": "/collections/allemotor",
    "green-50": "/collections/all50motor",
    "up-to-125": "/collections/all125motor",
    "126-150": "/collections/all150motor",
    "151-249": "/collections/all151motor",
    "heavy": "/collections/all-heavymotor",
    "white-manual": "/collections/allbike",
    "vespa": "/collections/allvespa",
}
PAGE_SIZE = 50
MAX_PAGES = 100
OUTPUT = Path(__file__).with_name("vehicles.json")
DESCRIPTION_FIELDS = ("cc", "warranty", "as_is", "image_urls", "mileage")

BRANDS = {
    "YAMAHA": ("山葉", "YAMAHA"),
    "SYM": ("三陽", "SYM"),
    "KYMCO": ("光陽", "KYMCO"),
    "HONDA": ("本田", "HONDA"),
    "SUZUKI": ("台鈴", "鈴木", "SUZUKI"),
    "KAWASAKI": ("川崎", "KAWASAKI"),
    "GOGORO": ("睿能", "GOGORO"),
    "AEON": ("宏佳騰", "AEON"),
    "BMW": ("BMW", "寶馬"),
    "HARTFORD": ("哈特佛", "HARTFORD"),
    "PGO": ("PGO", "摩特動力"),
    "VESPA": ("VESPA", "偉士牌"),
}
BRAND_MODELS = {
    "YAMAHA": ("勁戰", "FORCE", "AUGUR", "BWS", "MT-", "YZF"),
    "SYM": ("JET", "DRG", "MMBCU"),
    "KYMCO": ("LIKE", "RACING", "KRV", "MANY"),
    "HONDA": ("CBR", "CB650"),
    "SUZUKI": ("GSX",),
    "KAWASAKI": ("NINJA", "Z900"),
}
# Model names may omit the displacement or use a shorter model code.
MODEL_CC = {
    "YAMAHA": (
        (r"MT[- ]?0?3|YZF[- ]?R3", 321),
        (r"MT[- ]?15|\bR15|FORCE|AUGUR", 155),
        (r"勁戰|BWS|VINOORA", 125),
        (r"RS\s*NEO", 115),
    ),
    "SYM": (
        (r"DRG|MMBCU|JET\s*SL\s*(?:\+|PLUS|SUPER\s*C)", 158),
        (r"CLBCU|迪爵|JET\s*(?:SL|SR|S)\b", 125),
    ),
    "KYMCO": ((r"KRV", 180), (r"\bGP\b", 125)),
    "SUZUKI": ((r"SALUTO", 125),),
}
CC_VALUE = r"(?<![\d.])([1-9]\d{1,3})(?:\.\d+)?\s*(?:c\.?c\.?|cubic\s+centimeters?|cm[³3]|㏄)"
DISCOUNT_NO_WARRANTY = re.compile(r"特價車款[\s，、,：:]*無\s*保[固修]")
NO_WARRANTY = re.compile(
    r"(?:不\s*(?:另行|予|再)?\s*(?:提供|含|附有?|享有)?|未\s*提供|沒有(?:\s*提供)?|無)"
    r"\s*(?:任何)?\s*(?:原廠|售後)?\s*保[固修]"
)
WITH_WARRANTY = re.compile(r"保修|保固車款?|保固項目|(?:提供|享有|附有)\s*(?:.{0,16})保固")
MILEAGE = re.compile(
    r"里程(?:數)?\s*:\s*(?P<prefix>目前儀[表錶]里程\s*)?(?:約\s*)?"
    r"(?P<distance>[0-9][0-9x]*(?:\s*[,.]\s*[0-9x]+)*(?:\s*萬)?)\s*(?:公里|km\b)",
    re.I,
)
MILEAGE_NOTE = re.compile(r"\s*(?:(?:[,/]\s*)?(?:因)?儀[表錶][^()◉◎🔹📌]{0,75})?\([^()]{1,90}\)")


def vehicle_brand(model, fallback="其他"):
    upper = model.upper()
    for groups in (BRANDS, BRAND_MODELS):
        for label, terms in groups.items():
            if any(term in upper for term in terms):
                return label
    return fallback


def engine_cc(model, brand, description=""):
    if brand == "GOGORO" or re.search(r"\b(?:EC-?0[25]|EMOVING|IONEX|UR1|AI-?[134])\b|電動車", model, re.I):
        return None
    explicit = re.search(r"排氣量\s*[:：]?\s*" + CC_VALUE, description, re.I)
    explicit = explicit or re.search(CC_VALUE, model, re.I)
    if explicit:
        return int(explicit.group(1))
    for match in re.finditer(r"(?<![\d.])(50|[1-9]\d{2,3})(?![\d.]|\s*代)", model):
        cc = int(match.group(1))
        if cc <= 1800:
            return cc
    for pattern, cc in MODEL_CC.get(brand, ()):
        if re.search(pattern, model, re.I):
            return cc
    return None


def advertised_mileage(description):
    # Some product descriptions contain escaped comments pasted with mileage values.
    text = normalize("NFKC", re.sub(r"<!--.*?-->", "", description, flags=re.S))
    match = MILEAGE.search(text)
    if not match:
        return None
    distance = re.sub(r"\s*([,.])\s*", r"\1", match["distance"])
    prefix = (match["prefix"] or "").strip()
    note = MILEAGE_NOTE.match(text, match.end())
    if note:
        suffix = re.sub(r"^,\s*", "，", note[0].strip())
        suffix = re.sub(r"\(\s*(.*?)\s*\)", r"（\1）", suffix)
    else:
        suffix = ""
    return f"{prefix}約 {distance} 公里{suffix}"


def update_vehicle_details(vehicle, description):
    model = vehicle["model"]
    brand = vehicle_brand(model, vehicle["brand"])
    text = f'{vehicle["original_name"]} {description}'
    as_is = (
        "現況" in text
        or bool(DISCOUNT_NO_WARRANTY.search(text))
        or bool(re.search(r"不\s*提供\s*保[固修]", text))
    )
    warranty = None
    if as_is or NO_WARRANTY.search(text):
        warranty = False
    elif WITH_WARRANTY.search(text):
        warranty = True
    vehicle.update(
        brand=brand,
        cc=engine_cc(model, brand, description),
        as_is=as_is,
        warranty=warranty,
        mileage=advertised_mileage(description),
    )


class ProductDescription(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.parts = []
        self.meta = {}
        self.image_urls = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id") == "ProductDataStorage" and attrs.get("data-product"):
            try:
                product = json.loads(attrs["data-product"])
            except json.JSONDecodeError:
                product = {}
            images = product.get("images") if isinstance(product, dict) else None
            if isinstance(images, list):
                urls = []
                for image in images:
                    if not isinstance(image, dict) or image.get("type") != "Images":
                        continue
                    src = image.get("src") or image.get("img_url")
                    if isinstance(src, str) and src.startswith("https://cdn.store-assets.com/"):
                        urls.append(src)
                self.image_urls = list(dict.fromkeys(urls))
        if tag == "meta" and attrs.get("property"):
            self.meta[attrs["property"]] = attrs.get("content", "")
        if tag == "div":
            if self.depth or "product-description" in attrs.get("class", "").split():
                self.depth += 1
        if self.depth and tag in {"p", "div", "br", "li"}:
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag == "div" and self.depth:
            self.depth -= 1

    def handle_data(self, data):
        if self.depth:
            self.parts.append(data)

    def description(self):
        text = "".join(self.parts).strip()
        if not text and self.meta.get("og:type") == "product":
            text = self.meta.get("og:description", "")
        return re.sub(r"\s+", " ", text).strip()


class CollectionData(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.collection = None

    def handle_starttag(self, tag, attrs):
        if tag == "div":
            attrs = dict(attrs)
            if attrs.get("id") == "CollectionDataStorage":
                self.collection = json.loads(attrs["data-collection"])


def parse(product, previous):
    name = re.sub(r"\s+", " ", product["title"]).strip()
    price = product["price"] or None
    original_price = product["compare_at_price"]
    discounted = price is not None and original_price > price
    if discounted:
        name = f"優惠 {name}"
    store = re.search(r"【([^】]+)】", name)
    year = re.search(r"\b(?:19|20)\d{2}\b", name)
    stock = re.search(r"#\s*([A-Za-z0-9_-]+)", name)
    model = re.sub(r"【[^】]+】|\b(?:19|20)\d{2}\b|#\s*[A-Za-z0-9_-]+", "", name).strip()
    source_url = urljoin(BASE, product["url"])
    if (
        urlsplit(source_url).netloc != urlsplit(BASE).netloc
        or not urlsplit(source_url).path.startswith("/products/")
        or not store
        or not model
    ):
        raise RuntimeError(f"商品 {product['id']} 缺少有效門市、車名或網址")
    old_url = previous.get("source_url", "")
    if old_url and product_handle(old_url) == product_handle(source_url):
        source_url = old_url
    vehicle = {
        "store": store.group(1).strip(),
        "brand": vehicle_brand(model),
        "year": int(year.group()) if year else None,
        "model": model,
        "stock_number": stock.group(1) if stock else "",
        "price": price,
        "image_url": (product.get("featured_image") or {}).get("src", ""),
        "source_url": source_url,
        "source_product_id": product["id"],
        "original_name": name,
        "cc": None,
        "km": None,
        "warranty": None,
        "as_is": False,
    }
    if discounted:
        vehicle["compare_at_price"] = original_price
    return vehicle


def update_price_reductions(vehicles, previous):
    for vehicle in vehicles:
        old = previous.get(vehicle["source_url"], {})
        known_prices = (old.get("price"), old.get("previous_price"))
        reference = max((p for p in known_prices if type(p) is int and p > 0), default=0)
        price = vehicle["price"]
        # Keep the reference across unchanged or temporarily missing prices.
        if reference and (price is None or price < reference):
            vehicle["previous_price"] = reference


def fetch_product_details(source_url):
    # The product URL is sufficient. There is no need to download its photos.
    path = urlsplit(source_url).path
    product_path = path[path.index("/products/"):]
    url = BASE + quote(product_path, safe="/%")
    req = Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; RenMotorPublicCatalogSync/1.0)",
        "Accept-Encoding": "gzip",
    })
    with urlopen(req, timeout=12) as resp:
        body = resp.read()
        if resp.headers.get("Content-Encoding") == "gzip":
            body = gzip.decompress(body)
    parser = ProductDescription()
    parser.feed(body.decode("utf-8", "replace"))
    return parser.description(), parser.image_urls


def update_catalog_details(vehicles, previous, *, reuse_details=False):
    def update(vehicle):
        images = None
        try:
            description, images = fetch_product_details(vehicle["source_url"])
        except HTTPError as exc:
            if exc.code not in (404, 410):
                return exc
            description = ""
        except (OSError, ValueError) as exc:
            return exc
        update_vehicle_details(vehicle, description)
        if images is None:
            images = previous.get(vehicle["source_url"], {}).get("image_urls", [])
        vehicle["image_urls"] = images
        return None

    pending = []
    for vehicle in vehicles:
        old = previous.get(vehicle["source_url"], {})
        if (
            reuse_details
            and old.get("original_name") == vehicle["original_name"]
            and all(field in old for field in DESCRIPTION_FIELDS)
        ):
            vehicle.update({field: old[field] for field in DESCRIPTION_FIELDS})
        else:
            pending.append(vehicle)

    print(f"讀取 {len(pending)} 筆商品描述", flush=True)
    failures = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        for vehicle, error in zip(pending, pool.map(update, pending)):
            if error is None:
                continue
            failures.append(error)
            update_vehicle_details(vehicle, "")
            old = previous.get(vehicle["source_url"], {})
            for field in DESCRIPTION_FIELDS:
                if old.get(field) is not None:
                    vehicle[field] = old[field]
    if len(failures) > len(vehicles) // 2:
        raise RuntimeError(f"多數商品頁讀取失敗，保留舊檔：{failures[0]}")
    if failures:
        print(f"{len(failures)} 筆商品頁讀取失敗，沿用可取得的前次詳情：{failures[0]}", flush=True)


def fetch_collection_page(collection, page):
    url = f"{BASE}{collection}?limit={PAGE_SIZE}&page={page}&sort=featured"
    req = Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; RenMotorPublicCatalogSync/1.0)",
        "Accept-Encoding": "gzip",
    })
    with urlopen(req, timeout=30) as resp:
        body = resp.read()
        if resp.headers.get("Content-Encoding") == "gzip":
            body = gzip.decompress(body)
    parser = CollectionData()
    parser.feed(body.decode("utf-8", "replace"))
    data = parser.collection
    if (
        not isinstance(data, dict)
        or data.get("url") != collection
        or type(data.get("product_count")) is not int
        or data["product_count"] < 0
        or not isinstance(data.get("products"), list)
    ):
        raise RuntimeError(f"{collection} 第 {page} 頁缺少官方商品清單或總筆數")
    return data["product_count"], data["products"]


def fetch_collection(collection):
    total, products = fetch_collection_page(collection, 1)
    pages = (total + PAGE_SIZE - 1) // PAGE_SIZE
    if pages > MAX_PAGES:
        raise RuntimeError(f"{collection} 超過 {MAX_PAGES} 頁，無法確認全部商品")

    items = {}
    for page in range(1, max(1, pages) + 1):
        if page > 1:
            time.sleep(0.75)
            page_total, products = fetch_collection_page(collection, page)
            if page_total != total:
                raise RuntimeError(f"{collection} 商品總數在同步途中變動")
        expected = min(PAGE_SIZE, total - (page - 1) * PAGE_SIZE)
        if len(products) != expected:
            raise RuntimeError(f"{collection} 第 {page} 頁有 {len(products)} 筆商品，官方總數應有 {expected} 筆")
        for product in products:
            product_id = product["id"]
            if type(product_id) is not int or product_id in items:
                raise RuntimeError(f"{collection} 第 {page} 頁商品 ID 無效或重複")
            if type(product.get("available")) is not bool:
                raise RuntimeError(f"{collection} 商品 {product_id} 缺少庫存狀態")
            items[product_id] = product
    print(f"{collection}：取得 {len(items)} 筆商品", flush=True)
    return items


def product_handle(url):
    # Category links and inventory links use different collection prefixes.
    return unquote(urlsplit(url).path).split("/products/", 1)[-1].rstrip("/")


def fetch_inventory():
    with ThreadPoolExecutor(max_workers=5) as pool:
        catalog = pool.submit(fetch_collection, COLLECTION)
        branches = {
            store: pool.submit(fetch_collection, collection)
            for store, collection in BRANCH_COLLECTIONS.items()
        }
        categories = {
            category: pool.submit(fetch_collection, collection)
            for category, collection in CATEGORY_COLLECTIONS.items()
        }

        products = catalog.result()
        # Branch listings can carry vehicles that the global listing omits.
        for store, result in branches.items():
            added = 0
            for product_id, product in result.result().items():
                existing = products.get(product_id)
                if existing is not None:
                    if existing["available"] != product["available"]:
                        raise RuntimeError(f"{store} 商品 {product_id} 的在庫狀態與全站清單不一致")
                elif product["available"] and f"【{store}】" in product["title"]:
                    products[product_id] = product
                    added += 1
            if added:
                print(f"{store}：從門市清單補入 {added} 筆在庫商品", flush=True)

        product_groups = {}
        for category, result in categories.items():
            for product_id in result.result():
                product_groups.setdefault(product_id, []).append(category)
    return {key: product for key, product in products.items() if product["available"]}, product_groups


def main(*, reuse_details=False):
    try:
        products, product_groups = fetch_inventory()
    except (OSError, ValueError, KeyError, RuntimeError) as exc:
        print(f"首次讀取清單失敗，重新比對各清單：{exc}", flush=True)
        time.sleep(3)
        products, product_groups = fetch_inventory()

    if len(products) < 10:
        raise RuntimeError("在庫商品數量異常偏少，保留舊檔")
    previous_rows = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else []
    previous_by_id = {v["source_product_id"]: v for v in previous_rows if "source_product_id" in v}
    previous_by_handle = {
        product_handle(v["source_url"]): v for v in previous_rows if "source_product_id" not in v
    }
    vehicles = []
    previous = {}
    for product_id, product in products.items():
        old = previous_by_id.get(product_id) or previous_by_handle.get(product["handle"], {})
        vehicle = parse(product, old)
        vehicle["categories"] = product_groups.get(product_id, [])
        vehicles.append(vehicle)
        previous[vehicle["source_url"]] = old

    update_price_reductions(vehicles, previous)
    update_catalog_details(vehicles, previous, reuse_details=reuse_details)
    stores = sorted({v["store"] for v in vehicles})
    print(f"同步完成：{len(vehicles)} 筆；門市：{len(stores)} 個", flush=True)
    for store in stores:
        print(f"{store}: {sum(v['store']==store for v in vehicles)}", flush=True)
    # 首次資料須人工驗證後再上線；這裡產生 JSON，不碰 Supabase
    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(vehicles, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    temporary.replace(OUTPUT)

if __name__ == "__main__":
    try:
        main(reuse_details=os.environ.get("RENMOTOR_REUSE_PRODUCT_DETAILS") == "true")
    except Exception as exc:
        print(f"同步失敗：{exc}", file=sys.stderr)
        sys.exit(1)
