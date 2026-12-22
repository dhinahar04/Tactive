# Purchase Order App

A beginner-friendly Purchase Order application built with **React (plain CSS)**, **Spring Boot (JdbcTemplate)**, and **MySQL**.

## Project Structure

- `sql/schema.sql` — MySQL database, tables (`products`, `suppliers`, `purchase_orders`, `purchase_order_items`), and Section 5 sample data (10 products, 10 suppliers).
- `backend/` — Spring Boot REST API using `JdbcTemplate`.
- `frontend/` — React + Vite UI with plain CSS and Section 4 print layout.

## 1. Database Setup (MySQL)

1. Make sure MySQL Server is running.
2. Run the SQL script to create the database, tables, and sample data:

```bash
mysql -u root -p < sql/schema.sql
```

3. Update `backend/src/main/resources/application.properties` if your MySQL username or password is not `root` / `root`.

## 2. Run the Backend (Spring Boot)

```bash
cd backend
mvn spring-boot:run
```

The backend API will start on `http://localhost:8080`.

## 3. Run the Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
# Tactive
# Tactive
