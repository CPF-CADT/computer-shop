import 'reflect-metadata';
import { connectToDatabase, sequelize } from '../db/sequelize';
import { importScrapedCatalog } from './importScrapedCatalog';
import { seedDemoPurchases } from './seedDemoPurchases';
import { seedAdmin } from './seedAdmin';

export async function seedCatalog(): Promise<void> {
  if (!(await importScrapedCatalog())) {
    throw new Error('Missing data/scraped-catalog.json');
  }
  await seedAdmin();
  await seedDemoPurchases();
}

if (require.main === module) {
  connectToDatabase()
    .then(seedCatalog)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}
