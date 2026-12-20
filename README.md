# Smart Inventory Management System

Smart Inventory is a MERN inventory application for managing products, suppliers, stock levels, and sales from one dashboard. The React interface reads and updates live data through an Express API backed by MongoDB.

## Features

- **Dashboard:** product and supplier counts, stock units, sales revenue, inventory value, low/out-of-stock statistics, seven-day sales chart, category stock chart, recent sales, and low-stock alerts.
- **Products:** create, view, edit, delete, and search products by name or SKU; assign suppliers; view prices, quantities, and stock status.
- **Suppliers:** create, view, edit, and delete suppliers. Deletion is blocked while products reference a supplier.
- **Sales:** record a sale using a product and quantity; calculate its amount on the server, conditionally decrement stock, and view newest-first sales history.
- **Low stock:** view products at or below their configured threshold and navigate to edit a product.
- Responsive interface, INR currency formatting, form validation, and loading, empty, success, and error states.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, React Router, Vite, Axios, Lucide React, Recharts |
| Backend | Node.js, Express, Mongoose |
| Database | MongoDB Community Server (local standalone instance supported) |

## Architecture

The browser renders the React application and makes HTTP requests through a centralized Axios client. Express mounts the health, product, supplier, sales, and dashboard routers under `/api`; controllers validate requests and use Mongoose models to read or update MongoDB. Shared middleware handles unknown routes and API errors.

```text
React app (Vite)
    └── Axios → Express API (:5000)
                    ├── Routes → Controllers
                    ├── Central error / not-found middleware
                    └── Mongoose → MongoDB (smart_inventory)
```

### Folder structure

```text
.
├── client/
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/client.js
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       ├── main.jsx
│       └── utils/format.js
├── screenshots/
├── server/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

## Prerequisites

- Node.js 20.19+ (or 22.12+) and npm. On Windows, use `npm.cmd` as shown below.
- MongoDB Community Server running locally, with its default listener available at `127.0.0.1:27017`.

## Installation and local configuration

Install the backend and frontend packages in separate terminals:

```powershell
Set-Location .\server
npm.cmd install
```

```powershell
Set-Location .\client
npm.cmd install
```

Create `server/.env` (do not commit it) with your local MongoDB connection:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017
```

The server selects the `smart_inventory` database in `server/config/db.js`. Ensure the local MongoDB service is running before starting the API. The committed `.env.example` contains a placeholder URI; replace it with the local URI above in your private `server/.env`. Never put real credentials in this README or commit them.

The frontend defaults to `http://localhost:5000/api`. To override it, create `client/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Restart Vite after changing its environment file.

## Start the application

Start the backend from the `server` directory:

```powershell
Set-Location .\server
npm.cmd run dev
```

Start the React development server in a second terminal:

```powershell
Set-Location .\client
npm.cmd run dev
```

Vite prints the local frontend URL (normally `http://localhost:5173`). The API listens on port `5000` by default. Check `GET http://localhost:5000/api/health` to confirm that the server and database are connected.

## API reference

All endpoints are prefixed with `/api`. JSON responses use a `success` flag and a `data` value; collection responses also include `count`. Product and supplier list endpoints return `{ success, count, data }`; dashboard returns `{ success, data }`.

### Health

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Server and database status |

### Products

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/products` | List products (newest first) |
| `GET` | `/products?search=keyboard` | Search product name or SKU |
| `GET` | `/products/low-stock` | List products where quantity is at or below the threshold |
| `GET` | `/products/:id` | Get one product |
| `POST` | `/products` | Create a product |
| `PUT` | `/products/:id` | Update a product |
| `DELETE` | `/products/:id` | Delete a product |

Required create fields: `name`, `sku`, `category`, `costPrice`, `sellingPrice`, and integer `quantity`. Prices and stock cannot be negative. `sku` must be unique. `lowStockThreshold` defaults to `10`; `description` and `supplier` are optional.

Example:

```json
{
  "name": "Wireless Keyboard",
  "sku": "KEY-001",
  "category": "Accessories",
  "description": "Compact wireless keyboard",
  "costPrice": 1200,
  "sellingPrice": 1800,
  "quantity": 25,
  "lowStockThreshold": 5,
  "supplier": null
}
```

### Suppliers

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/suppliers` | List suppliers |
| `GET` | `/suppliers/:id` | Get one supplier |
| `POST` | `/suppliers` | Create a supplier |
| `PUT` | `/suppliers/:id` | Update a supplier |
| `DELETE` | `/suppliers/:id` | Delete an unreferenced supplier |

`name` is required. `email`, `phone`, `address`, and `company` are optional; provided email values are validated.

### Sales

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/sales` | Record a sale and decrement stock |
| `GET` | `/sales` | List sales, newest first |
| `GET` | `/sales/:id` | Get one sale |

Create a sale with a valid product ID and positive integer quantity:

```json
{
  "product": "PRODUCT_OBJECT_ID",
  "quantity": 2
}
```

The server snapshots the product name, SKU, and selling price, calculates `totalAmount`, and checks/decrements available stock atomically at the product-document level.

### Dashboard

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/dashboard` | Dashboard metrics and chart/table data |

The response `data` contains `totalProducts`, `totalSuppliers`, `totalStockUnits`, `lowStockProductCount`, `outOfStockProductCount`, `totalInventoryValue`, `totalSalesRevenue`, `totalSalesCount`, `recentSales` (up to five), `lowStockProducts`, `categoryStock`, and `dailySales` (seven UTC calendar days, including days with no sales). Inventory value is calculated from current quantity multiplied by product cost price.

### Errors

Validation errors and malformed IDs return HTTP `400`; missing records return `404`; duplicate SKUs and insufficient stock return `409`. Deleting a supplier referenced by a product also returns `409`. Error responses use `{ "success": false, "message": "..." }`.

## Application screenshots

Screenshots below are the existing images in the repository's `screenshots/` directory.

### Dashboard

![Smart Inventory dashboard](screenshots/Screenshot%202026-12-20%20105823.png)

### Products

![Smart Inventory products](screenshots/Screenshot%202026-12-20%20105920.png)

### Suppliers

![Smart Inventory suppliers](screenshots/Screenshot%202026-12-20%20105926.png)

### Sales

![Smart Inventory sales](screenshots/Screenshot%202026-12-20%20105933.png)

### Low stock

![Smart Inventory low stock](screenshots/Screenshot%202026-12-20%20105941.png)

## CodeZero development activities

1. **Backend foundation** — ES-module Express server, local MongoDB/Mongoose connection, health endpoint, centralized errors and not-found handling. Work item: `6b267b231e966c2ba1d5200f`.
2. **Product and Supplier management** — models, validation, CRUD/search/low-stock routes, and protection for suppliers referenced by products. Work item: `6b268c7c18b0984e7713a257`.
3. **Sales and dashboard APIs** — sale model and history, atomic conditional stock decrement with compensating restoration, and dashboard aggregations. Work item: `6b268f041b66acaa64ceafc3`.
4. **React frontend** — responsive dashboard and product, supplier, sales, and low-stock pages wired to the API. Work item: `6b2690939fdaa47ee6529418`.

## Verification performed

The following checks were run during implementation:

- Product and supplier API smoke checks against local MongoDB passed for CRUD, name/SKU search, low-stock detection, duplicate SKU rejection (`409`), invalid prices/quantities and references, invalid IDs, missing records, and supplier deletion protection. Generated verification records were cleaned up.
- Sales and dashboard smoke checks passed for successful sale creation, server-calculated totals, stock decrement, insufficient-stock rejection (`409`), invalid IDs/quantities, newest-first history, dashboard metrics, category and low-stock data, and seven daily sales buckets. Generated test records were cleaned up.
- Client `npm.cmd run build` passed. Client `npm.cmd run lint` passed.
- Backend GET smoke checks for `/api/health`, `/api/products`, `/api/products/low-stock`, `/api/suppliers`, `/api/sales`, and `/api/dashboard` returned HTTP `200`.
- Vite served the application page and React modules successfully. Browser testing was not performed as part of these recorded checks.
- `git diff --check` passed during frontend implementation.

## Known limitations and future improvements

- **Standalone MongoDB consistency:** Stock decrement and sale insertion are separate writes because a standalone MongoDB server does not support the multi-document transactions needed to make both writes atomic. The API attempts to restore stock if sale insertion fails, but a process crash between writes or a restoration failure can leave inventory and sales inconsistent.
- **Compensation failure path:** The compensation logic is implemented, but the path where restoration itself fails was not exercised in smoke testing.
- **Automated tests:** The repository has no committed automated API/UI test suite. The server's current `npm test` script is a placeholder; verification used smoke checks.
- **Dashboard consistency:** Dashboard metrics are assembled from separate database reads and can momentarily reflect concurrent updates. Inventory value uses current cost price and current quantity.
- **Bundle size:** Vite's production build reports a minified JavaScript chunk of approximately 788 kB, above its 500 kB advisory threshold (about 235 kB gzip). Route-level code splitting and bundle analysis are possible improvements.
- **No authentication:** The API and frontend currently have no authentication or role-based access control.

Future work could add committed API and UI tests, reconciliation for interrupted sales, pagination for growing product/sales lists, route-level bundle splitting, and authentication/authorization.

## Developer

**Pushpak Naidu**
