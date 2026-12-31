# GOD PC catalog scraper

Open [scrape_catalog.ipynb](scrape_catalog.ipynb) in Jupyter and run the cells in order.
The notebook installs Scrapy into its Python kernel environment and runs the
companion spider in a separate process.

From the repository root, the equivalent command is

```bash
python3 -m pip install -r tools/catalog-scraper/requirements.txt
python3 tools/catalog-scraper/scrape_catalog.py --limit 20
```

The spider reads the public category pages, respects robots.txt and limits
requests to one at a time. It selects up to 20 products per category, rotating
through recognized brands when possible. Brand names are detected from
explicit names or laptop and monitor sections. Unrecognized brands are
recorded as Unknown.

The output is `server/data/scraped-catalog.json`. The site does not provide
individual product links on these cards, so source URLs point to category
pages. Images remain hosted on the source site. Missing prices are stored as
null. Review the data and image usage rights before publishing.

## Import

The backend imports the JSON on startup. Products without prices are stored
as inactive with zero stock. Enter a positive USD price in the JSON and
restart to activate a previously unpriced product. Priced products receive
a demo stock quantity of one. Existing product edits are preserved.

To import locally after refreshing the JSON, run

```bash
cd server
npm run build
npm run seed:catalog
```

Commit the JSON for deployment. The backend needs no Python or Scrapy at
runtime. Running the scraper again replaces the JSON, including manual edits.
