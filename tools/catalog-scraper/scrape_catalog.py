"""Collect public GOD PC category cards and export a demo seed catalog."""
import argparse
import hashlib
import json
import re
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

import scrapy
from scrapy.crawler import CrawlerProcess

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUTPUT = ROOT / "server" / "data" / "scraped-catalog.json"
BASE = "https://www.godofpcgame.com"
GROUPS = ["Laptop", "PC | MONITOR", "Accessories", "PC PARTS", "GAMING CHAIR | TABLE"]

# The site uses section IDs for both categories and brands.
CATEGORY_NAMES = {
    "case": "Computer Cases", "cooling system": "Cooling Systems",
    "graphic card": "Graphics Cards", "motherboard": "Motherboards",
    "ram": "Memory", "pc build": "Desktop PCs", "msi monitor": "Monitors",
    "rog & tuf monitor": "Monitors", "pro art series": "Monitors",
    "dell": "Monitors", "gigabyte": "Monitors", "mouse": "Mice",
    "keyboard": "Keyboards", "headset": "Headsets", "controller": "Controllers",
    "monitorr arm": "Monitor Arms", "mousepad": "Mouse Pads",
    "speaker": "Speakers", "mircrophone": "Microphones", "webcam": "Webcams",
    "adapter": "Adapters", "keycap": "Keycaps", "flash": "Flash Drives",
    "external": "External Storage", "lan & wifi": "Network Adapters",
    "backpack": "Backpacks", "dxracer": "Gaming Chairs",
}
BRANDS = [
    "ASUS", "MSI", "Lenovo", "Acer", "Alienware", "Razer", "Dell", "HP",
    "Gigabyte", "AORUS", "AMD", "Intel", "Corsair", "Kingston", "G.Skill",
    "Samsung", "Western Digital", "Crucial", "XPG", "Xigmatek", "NZXT",
    "Cooler Master", "Thermalright", "DeepCool", "Jungle Leopard",
    "AULA", "Logitech", "TANGZU", "HyperX", "SteelSeries", "Redragon",
    "Fantech", "Edifier", "DXRACER", "BenQ", "ViewSonic", "Zotac",
]
LAPTOP_BRANDS = {
    "msi gaming": "MSI", "asus rog strix": "ASUS", "asus gamming": "ASUS",
    "lenovo": "Lenovo", "acer": "Acer", "alienware": "Alienware", "razer": "Razer",
}


def detect_brand(name, section, group):
    if group == "Laptop":
        return LAPTOP_BRANDS.get(section.lower(), "Unknown")
    if group == "PC | MONITOR":
        monitor_brands = {"msi monitor": "MSI", "rog & tuf monitor": "ASUS",
                          "pro art series": "ASUS", "dell": "Dell", "gigabyte": "Gigabyte"}
        if section.lower() in monitor_brands:
            return monitor_brands[section.lower()]
    if group == "GAMING CHAIR | TABLE" and section.lower() == "dxracer":
        return "DXRACER"
    matches = [(m.start(), brand) for brand in BRANDS
               if (m := re.search(r"(?<![\w])" + re.escape(brand) + r"(?![\w])", name, re.I))]
    return min(matches)[1] if matches else "Unknown"


def choose_diverse(records, limit):
    """Round robin across known brands, then fill from unknown brands."""
    buckets = defaultdict(deque)
    for record in records:
        buckets[record["brand"]].append(record)
    result = []
    known = [brand for brand in buckets if brand != "Unknown"]
    while known and len(result) < limit:
        for brand in list(known):
            if len(result) >= limit:
                break
            result.append(buckets[brand].popleft())
            if not buckets[brand]:
                known.remove(brand)
    result.extend(list(buckets.get("Unknown", ()))[:max(0, limit - len(result))])
    return result


class GodPcSpider(scrapy.Spider):
    name = "god_pc_catalog"
    custom_settings = {
        "ROBOTSTXT_OBEY": True,
        "CONCURRENT_REQUESTS": 1,
        "DOWNLOAD_DELAY": 1.0,
        "DOWNLOAD_TIMEOUT": 30,
        "RETRY_TIMES": 2,
        "USER_AGENT": "ComputerShopDemoCatalog/1.0",
        "LOG_LEVEL": "INFO",
    }

    def __init__(self, limit=20, **kwargs):
        super().__init__(**kwargs)
        self.limit = int(limit)
        self.records = defaultdict(list)
        self.seen = set()
        self.pages = 0

    async def start(self):
        for group in GROUPS:
            url = BASE + "/category/" + quote(group, safe="")
            yield scrapy.Request(url, callback=self.parse, cb_kwargs={"group": group})

    def parse(self, response, group):
        self.pages += 1
        for section in response.css(".product-section"):
            label = section.xpath(
                'preceding::div[contains(concat(" ",normalize-space(@class)," "), " logo-brand ")][1]/@id'
            ).get(default="").strip()
            if group == "Laptop":
                category = "Laptops"
            elif group == "PC | MONITOR":
                category = "Desktop PCs" if label.lower() == "pc build" else "Monitors"
            else:
                category = CATEGORY_NAMES.get(label.lower(), label.strip().title())
            if not category:
                continue
            for card in section.css(".card"):
                name = " ".join(card.css(".product-title ::text").getall()).strip()
                price_text = " ".join(card.css(".price ::text").getall())
                price_match = re.search(r"\$\s*([\d,]+(?:\.\d{1,2})?)", price_text)
                image = card.css(".card-img img::attr(src)").get()
                if not name or not image:
                    continue
                key = (category.casefold(), name.casefold())
                if key in self.seen:
                    continue
                self.seen.add(key)
                code = "GPC-" + hashlib.sha256(("|".join(key)).encode()).hexdigest()[:24].upper()
                description = " ".join(card.css(".description ::text").getall())
                self.records[category].append({
                    "product_code": code,
                    "name": name,
                    "brand": detect_brand(name, label, group),
                    "category": category,
                    "type": category,
                    "price": float(price_match.group(1).replace(",", "")) if price_match else None,
                    "currency": "USD",
                    "image_path": response.urljoin(image),
                    "description": re.sub(r"\s+", " ", description).strip()[:4000],
                    "source_url": response.url,
                })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=20, help="Maximum products per category")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit must be positive")
    process = CrawlerProcess()
    crawler = process.create_crawler(GodPcSpider)
    process.crawl(crawler, limit=args.limit)
    process.start()
    spider = crawler.spider
    if spider is None or not spider.records:
        raise SystemExit("No products collected. Check the site response and robots.txt. Existing output was not changed.")
    products = [product for category in sorted(spider.records)
                for product in choose_diverse(spider.records[category], args.limit)]
    output = {"source": BASE, "collected_at": datetime.now(timezone.utc).isoformat(), "products": products}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temporary = args.output.with_suffix(args.output.suffix + ".tmp")
    temporary.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(args.output)
    print(f"Saved {len(products)} products to {args.output}")
    for category in sorted(spider.records):
        print(f"  {category}: {min(args.limit, len(spider.records[category]))}")
    if spider.pages < len(GROUPS):
        print(f"Warning: only {spider.pages}/{len(GROUPS)} category pages were parsed.")


if __name__ == "__main__":
    main()
