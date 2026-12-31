import fs from 'node:fs/promises';
import path from 'node:path';
import { Brand, Category, Product, TypeProduct } from '../db/models';

interface ScrapedProduct {
  product_code: string;
  name: string;
  brand: string;
  category: string;
  type: string;
  price: number | null;
  currency: string;
  image_path: string;
  description: string;
  source_url: string;
}

function isProduct(value: unknown): value is ScrapedProduct {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return typeof p.product_code === 'string' && p.product_code.length > 0 && p.product_code.length <= 50 &&
    typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 255 &&
    typeof p.brand === 'string' && p.brand.length > 0 && p.brand.length <= 100 &&
    typeof p.category === 'string' && p.category.length > 0 && p.category.length <= 100 &&
    typeof p.type === 'string' && p.type.length > 0 && p.type.length <= 100 &&
    (p.price === null || (typeof p.price === 'number' && Number.isFinite(p.price) && p.price > 0)) &&
    p.currency === 'USD' && typeof p.image_path === 'string' && p.image_path.length <= 255 &&
    typeof p.description === 'string' && typeof p.source_url === 'string';
}

export async function importCatalog(fileName: string): Promise<boolean> {
  const file = path.resolve('data', fileName);
  let contents: string;
  try {
    contents = await fs.readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
  const data = JSON.parse(contents) as { products?: unknown };
  if (!Array.isArray(data.products) || !data.products.every(isProduct)) {
    throw new Error('Invalid scraped catalog: check product fields and USD prices.');
  }
  for (const item of data.products) {
    const [category] = await Category.findOrCreate({ where: { title: item.category } });
    const [type] = await TypeProduct.findOrCreate({ where: { name: item.type } });
    const [brand] = await Brand.findOrCreate({ where: { name: item.brand } });
    await Product.findOrCreate({
      where: { product_code: item.product_code },
      defaults: {
        product_code: item.product_code,
        name: item.name,
        description: item.source_url ? `${item.description}\nSource: ${item.source_url}` : item.description,
        price: item.price ?? 0,
        stock_quantity: item.price === null ? 0 : 1,
        image_path: item.image_path,
        is_active: item.price !== null,
        brand_id: brand.id,
        category_id: category.category_id,
        type_id: type.type_id,
      },
    });

  }
  console.log(`Catalog ${fileName} ready: ${data.products.length} products.`);
  return true;
}

export function importScrapedCatalog(): Promise<boolean> {
  return importCatalog('scraped-catalog.json');
}
