import 'reflect-metadata';
import { Sequelize } from 'sequelize-typescript';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import * as allModels from './models';
import { createCatalogViews } from './catalogViews';

dotenv.config();

const storage = path.resolve(process.env.SQLITE_PATH || 'storage/shop.sqlite');
fs.mkdirSync(path.dirname(storage), { recursive: true });

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
  models: Object.values(allModels),
});

export async function connectToDatabase(): Promise<void> {
  try {
    await sequelize.authenticate();
    // Create missing tables without dropping existing data.
    await sequelize.sync();
    await createCatalogViews(sequelize);
    console.log(`Connected to SQLite at ${storage}`);
  } catch (error) {
    console.error('SQLite connection failed:', error);
    throw error;
  }
}
