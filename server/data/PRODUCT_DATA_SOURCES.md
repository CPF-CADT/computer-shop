# Catalog source

The catalog in `scraped-catalog.json` comes from
[GOD PC Computer](https://www.godofpcgame.com/) public category pages.
The Scrapy notebook is in `tools/catalog-scraper`.

The source URLs point to category pages. Images remain hosted by the source.
Brands are taken from names or section labels where identifiable. Missing
prices are null and imported as inactive. The source does not provide stock
quantities. The importer uses a quantity of one for priced products as a
demo availability placeholder.

Review image and data usage rights before publishing.
