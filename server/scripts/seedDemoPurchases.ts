import { createHash, randomBytes } from 'node:crypto';
import { Op, Transaction } from 'sequelize';
import { Address, Customer, OrderItem, Orders, Product, ProductFeedback } from '../db/models';
import { OrderStatus } from '../db/models/Enums';
import { sequelize } from '../db/sequelize';

const BUYER_COUNT = 10_000;
const BATCH_SIZE = 200;
const DELIVERY = 'Demo delivery';
const ADDRESS = 'Demo order address';

function batches<T>(items: T[]): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) result.push(items.slice(i, i + BATCH_SIZE));
  return result;
}

function phone(index: number): string {
  return `DEMO-CUSTOMER-${String(index + 1).padStart(5, '0')}`;
}

function randomFor(index: number): () => number {
  let state = (index + 1) * 2654435761 >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

async function seedPurchases(transaction: Transaction): Promise<void> {
  // Only active products imported from the scraped catalog can be purchased.
  const products = await Product.findAll({
    where: { product_code: { [Op.like]: 'GPC-%' }, is_active: true, price: { [Op.gt]: 0 } },
    order: [['product_code', 'ASC']], transaction,
  });
  if (!products.length) return;

  const existing = await Customer.findAll({
    where: { phone_number: { [Op.like]: 'DEMO-CUSTOMER-%' } }, transaction,
  });
  const existingPhones = new Set(existing.map((buyer) => buyer.phone_number));
  const password = createHash('sha256').update(randomBytes(32)).digest('hex');
  const names = ['Dara', 'Sophea', 'Vanna', 'Lina', 'Sokha', 'Malis', 'Rith', 'Nita'];
  const missing = [];
  for (let i = 0; i < BUYER_COUNT; i++) {
    if (!existingPhones.has(phone(i))) {
      missing.push({ phone_number: phone(i), name: `Demo ${names[i % names.length]} ${i + 1}`, password, is_verifyed: false });
    }
  }
  for (const batch of batches(missing)) await Customer.bulkCreate(batch, { transaction });

  const buyers = await Customer.findAll({
    where: { phone_number: { [Op.like]: 'DEMO-CUSTOMER-%' } }, transaction,
  });
  const byPhone = new Map(buyers.map((buyer) => [buyer.phone_number, buyer]));
  const demoBuyers = Array.from({ length: BUYER_COUNT }, (_, i) => byPhone.get(phone(i))!);
  const addresses = await Address.findAll({ where: { street_line: ADDRESS }, transaction });
  const addressIds = new Map(addresses.map((address) => [address.customer_id, address.address_id]));
  const missingAddresses = demoBuyers.filter((buyer) => !addressIds.has(buyer.customer_id)).map((buyer) => ({
    customer_id: buyer.customer_id, street_line: ADDRESS, district: 'Demo district', province: 'Phnom Penh',
  }));
  for (const batch of batches(missingAddresses)) await Address.bulkCreate(batch, { transaction });
  for (const address of await Address.findAll({ where: { street_line: ADDRESS }, transaction })) {
    addressIds.set(address.customer_id, address.address_id);
  }

  const existingOrders = await Orders.findAll({ where: { express_handle: DELIVERY }, transaction });
  const ordered = new Set(existingOrders.map((order) => order.customer_id));
  const newOrders = [];
  const now = Date.now();
  for (let i = 0; i < demoBuyers.length; i++) {
    const buyer = demoBuyers[i];
    if (ordered.has(buyer.customer_id)) continue;
    newOrders.push({
      customer_id: buyer.customer_id, address_id: addressIds.get(buyer.customer_id)!,
      express_handle: DELIVERY, order_status: OrderStatus.DELIVERED,
      order_date: new Date(now - Math.floor(randomFor(i)() * 180 * 86400000)),
    });
  }
  for (const batch of batches(newOrders)) await Orders.bulkCreate(batch, { transaction });
  if (!newOrders.length) return;

  const orders = await Orders.findAll({ where: { express_handle: DELIVERY }, transaction });
  const byBuyer = new Map(orders.map((order) => [order.customer_id, order]));
  const newBuyerIds = new Set(newOrders.map((order) => order.customer_id));
  const items = [];
  const reviews = [];
  const comments = [
    'Easy to install in my build.', 'Good value for my setup.',
    'The component matched the listed specifications.', 'The item arrived in good condition.',
  ];
  for (let i = 0; i < demoBuyers.length; i++) {
    const buyer = demoBuyers[i];
    if (!newBuyerIds.has(buyer.customer_id)) continue;
    const order = byBuyer.get(buyer.customer_id)!;
    const random = randomFor(i);
    const count = Math.min(1 + Math.floor(random() * 3), products.length);
    const chosen = new Set<number>();
    while (chosen.size < count) {
      const pool = random() < 0.55 ? Math.min(12, products.length) : products.length;
      chosen.add(Math.floor(random() * pool));
    }
    const selected = Array.from(chosen, (index) => products[index]);
    for (const product of selected) {
      items.push({ order_id: order.order_id, product_code: product.product_code, qty: 1, price_at_purchase: Number(product.price) });
    }
    reviews.push({
      customer_id: buyer.customer_id, product_code: selected[0].product_code,
      rating: random() < 0.8 ? 5 : 4,
      comment: `Demo purchase review: ${comments[Math.floor(random() * comments.length)]}`,
      feedback_date: new Date(new Date(order.order_date).getTime() + 86400000),
    });
  }
  for (const batch of batches(items)) await OrderItem.bulkCreate(batch, { transaction });
  for (const batch of batches(reviews)) await ProductFeedback.bulkCreate(batch, { transaction });
  console.log(`Created ${newOrders.length} demo purchases and reviews.`);
}

export async function seedDemoPurchases(): Promise<void> {
  await sequelize.transaction(seedPurchases);
}
