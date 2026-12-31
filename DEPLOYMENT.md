# Deploy Tech Gear

Deploy the backend first to Render, then deploy the client to Vercel using the
Render URL. Commit and push the repository, including
`server/data/scraped-catalog.json` and `client/vercel.json`. Do not commit
`.env`, `node_modules`, or the local SQLite file.

## 1. Render backend

Create a **Web Service** from the Git repository.

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Root Directory | `server` |
| Build Command | `npm ci && npm run build` |
| Start Command | `npm start` |

Set these environment variables in Render

| Key | Value |
| --- | --- |
| `NODE_VERSION` | `22` |
| `JWT_SECRET` | A random secret generated for this deployment |
| `IS_CHECK_2FA` | `0` |

Generate a JWT secret locally with `openssl rand -hex 32` and paste the result
into Render. Render supplies `PORT` automatically. No database credentials are
needed. Leave `SQLITE_PATH` unset for the default `storage/shop.sqlite`.

The backend creates SQLite and seeds the scraped catalog, demo buyers and
admin on startup. Without a persistent disk, runtime changes can disappear on
restart or redeploy. This setup is for a demo.

Optional integrations require their own environment variables. For Cloudinary
use `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET`. For Telegram use `TELEGRAM_BOT_TOKEN` and
`TELEGRAM_GROUP_CHAT_ORDERS_ID`. Bakong payments require `BAKONG_TOKEN`,
`BAKONG_BANK_ACCOUNT`, `MERCHANT_NAME`, `MERCHANT_CITY` and `PHONE_NUMBER`.
SMS requires `INFOBIP_BASE_URL` and `INFOBIP_API_KEY`.

After deployment, copy the service URL, for example
`https://tech-gear-api.onrender.com`.

## 2. Vercel frontend

Import the same Git repository as a new Vercel project.

| Setting | Value |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | `client` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js Version | 22.x |

Add the environment variable `VITE_API_URL` with the Render URL followed by
`/api/`, for example `https://tech-gear-api.onrender.com/api/`. Deploy.
The client configuration includes a rewrite for React routes such as
`/build-pc`. Redeploy the client after changing its environment variables.

## API documentation

[Live Swagger API docs](https://computer-shop-8rrh.onrender.com/api-docs/)

Set Render Health Check Path to `/health`.

## Demo admin

Sign in at `/login` with `admin@techgear.com` and `Admin@123`. Staff login
does not require 2FA. The password is hardcoded for the demo and should be
changed before exposing a real store.

## References

- [Render Node deployment](https://render.com/docs/deploy-node-express-app)
- [Render filesystem and disks](https://render.com/docs/disks)
- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
