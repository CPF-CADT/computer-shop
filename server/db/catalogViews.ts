import { Sequelize } from 'sequelize-typescript';

export async function createCatalogViews(sequelize: Sequelize): Promise<void> {
  await sequelize.query('CREATE INDEX IF NOT EXISTS idx_orderitem_product_code ON orderitem(product_code)');
  await sequelize.query('DROP VIEW IF EXISTS productshowinformation');
  await sequelize.query('DROP VIEW IF EXISTS customerFeedbackForProduct');
  await sequelize.query(`
    CREATE VIEW productshowinformation AS
    SELECT
      p.product_code, p.name, p.description, p.price, p.stock_quantity,
      p.image_path, p.is_active, p.last_restock_date,
      p.brand_id, b.name AS brand_name,
      p.category_id, c.title AS category_title,
      p.type_id, t.name AS type_product,
      COALESCE((
        SELECT pr.discount_type
        FROM productpromotion pp
        JOIN promotion pr ON pr.promotion_id = pp.promotion_id
        WHERE pp.product_code = p.product_code
          AND CURRENT_TIMESTAMP BETWEEN pr.start_date AND pr.end_date
        ORDER BY pr.discount_value DESC LIMIT 1
      ), '') AS discount_type,
      COALESCE((
        SELECT pr.discount_value
        FROM productpromotion pp
        JOIN promotion pr ON pr.promotion_id = pp.promotion_id
        WHERE pp.product_code = p.product_code
          AND CURRENT_TIMESTAMP BETWEEN pr.start_date AND pr.end_date
        ORDER BY pr.discount_value DESC LIMIT 1
      ), 0) AS discount_value,
      COALESCE((SELECT AVG(pf.rating) FROM productfeedback pf WHERE pf.product_code = p.product_code), 0) AS average_rating,
      COALESCE((SELECT COUNT(*) FROM productfeedback pf WHERE pf.product_code = p.product_code), 0) AS feedback_count,
      (SELECT COUNT(DISTINCT o.customer_id) FROM orderitem oi
       JOIN orders o ON o.order_id = oi.order_id
       WHERE oi.product_code = p.product_code AND o.order_status = 'Delivered') AS buyer_count
    FROM product p
    LEFT JOIN brand b ON b.id = p.brand_id
    LEFT JOIN category c ON c.category_id = p.category_id
    LEFT JOIN typeproduct t ON t.type_id = p.type_id
  `);

  await sequelize.query(`
    CREATE VIEW customerFeedbackForProduct AS
    SELECT
      pf.feedback_id,
      pf.product_code,
      pf.rating,
      c.name AS customer_name,
      c.profile_img_path AS user_profile_path,
      pf.comment,
      pf.feedback_date
    FROM productfeedback pf
    JOIN customer c ON c.customer_id = pf.customer_id
  `);

}
