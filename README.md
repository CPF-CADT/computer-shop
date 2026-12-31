# 🖥️ Online Marketplace for Tech Products

This project is a full-featured e-commerce platform developed specifically for the Cambodian tech retail market. It enables customers to browse, purchase, and pay for technology products through a user-friendly, mobile-responsive interface.

Designed with the local ecosystem in mind, the platform integrates real-time KHQR payments via the Bakong system and provides instant Telegram notifications to administrators upon successful transactions. It also features secure user authentication, efficient order management, and a robust admin dashboard—making it a powerful solution for digital commerce in Cambodia.

Key highlights include:

- ✅ KHQR Payments via Bakong
- ✅ Real-time Telegram notifications for new orders
- ✅ Secure authentication with JWT
---

## 👥 Meet the Team

This project was developed by **G3 (SE GEN 10)**. Below are the team members:

- **Phy Vathanak** — Frontend & Backend, Database Design  
- **Choun Rathanak** — Frontend, UML Design  
- **Chhun Sivheng** — UI/UX Design, Frontend
- **Cheng Chanpanha** — UML Design  


---

## ✨ Key Features

### 🛒 Customer Side
- Browse and search for tech products by category or brand
- Add items to cart and checkout easily
- Secure login & order history tracking
- Pay in real-time using **Bakong KHQR**
- Instant order confirmation after payment

### 🛠️ Admin Side
- Secure admin dashboard for managing orders and inventory
- Real-time Telegram notifications on successful payments
- Track order status and update delivery stages
- Full control over product listings and discounts

---

## 🚀 Technology Used

| Category         | Technology                             |
|------------------|-----------------------------------------|
| Frontend         | React.js, Tailwind CSS                  |
| Backend          | Node.js, Express.js, TypeScript         |
| Database         | SQLite, Sequelize                                   |
| Authentication   | JWT (JSON Web Tokens)           |
| Payments         | KHQR (Bakong Network)                   |
| Notifications    | Telegram Bot API, InfoBip SMS API       |
| File Upload      | Cloudinary                              |

---

## API documentation

[Live Swagger API docs](https://computer-shop-8rrh.onrender.com/api-docs/)

Health endpoint [GET /health](https://computer-shop-8rrh.onrender.com/health).

## 🔧 System Design & API

### ⚙️ Architecture

The backend uses a **modular structure** with clear separation of controllers, services, and repositories. All APIs are **stateless and RESTful**, using **JWT authentication** to allow horizontal scaling and secure endpoints.

### 👣 User Flow

Login/Register → Browse Products → View Details → Add to Cart → Checkout → KHQR Payment → Success

## 🌐 Hosting & Deployment
This project is hosted using a modern multi-service architecture to ensure scalability and performance:

### Backend and database

Deploy the Express backend to Render. SQLite is stored in the backend filesystem.
The default path is `storage/shop.sqlite` relative to the backend working directory.
Set `SQLITE_PATH` to change it.

For the demo, the filesystem can be ephemeral. A fresh deployment recreates the
tables and imports the saved scraped catalog. Accounts, orders and
other changes can be lost on restart or redeploy. No separate database service
is required.

### Frontend

Deploy the Vite client to Vercel with `VITE_API_URL` set to the backend API URL,
for example `https://your-backend.onrender.com/api/`. This value is included at
build time.

### Run locally

From `server`:

```bash
npm ci
npm run build
npm start
```

From `client`:

```bash
npm ci
npm run dev
```

The backend defaults to port 3000. The client defaults to
`http://localhost:3000/api/`. Set `JWT_SECRET` and configure integration
credentials in `server/.env` as needed. The catalog seed needs no Cloudinary
credentials.

### Deploy with Docker locally

```bash
docker compose up --build
```

Open http://localhost:5173. The API is available at http://localhost:3002/api/.
Removing the backend container also removes its SQLite file.

### SQLite limitations

MySQL server account management and MySQL backup recovery endpoints return
HTTP 501 with SQLite. Application customer and staff accounts remain in the
application database. The seed inserts missing products and preserves existing
product edits on startup. Scraped products without source prices are inactive.
Stock quantities are demo values. See the [Scrapy notebook](tools/catalog-scraper/scrape_catalog.ipynb)
for refreshing the catalog.

---
## 🙏 Acknowledgments

Special thanks to:

- Mr. Kim Ang Kheang, Backend Lecturer  
- Mrs. Sim Sisavuthary, Software Engineering Lecturer  
- Mr. Thear Sophal, Database Lecturer  

for their valuable guidance and support throughout this project.

## Catalog seed

Startup imports only `server/data/scraped-catalog.json`. The site does not
provide stock quantities, so the importer uses one as a demo availability
placeholder for priced products. Products without source prices remain inactive.
Existing product edits are preserved on startup.

To import locally after refreshing the notebook, run

```bash
cd server
npm run build
npm run seed:catalog
```

Top Products ranks by distinct buyers with delivered orders. The demo seed
creates 10,000 synthetic buyers, orders and reviews using priced scraped
products only. Reviews are labeled as demo reviews. With no orders, the
ranking falls back to product code.
