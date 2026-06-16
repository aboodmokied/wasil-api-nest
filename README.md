# Wasil API 🚀

[![NestJS](https://img.shields.io/badge/framework-NestJS-E0234E?style=flat&logo=nestjs)](https://nestjs.com/)
[![Prisma ORM](https://img.shields.io/badge/ORM-Prisma-2D3748?style=flat&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/database-PostgreSQL-4169E1?style=flat&logo=postgresql)](https://www.postgresql.org/)
[![TypeScript](https://img.shields.io/badge/language-TypeScript-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)

Wasil API is a high-performance backend system designed for a smart, batch-based delivery and food ordering platform. Built on top of **NestJS**, it leverages **Prisma ORM** and **PostgreSQL** to handle dynamic delivery batch calculations, real-time status updates, restaurant menu hierarchies, and secure user management.

---

## ✨ Key Features

- 📦 **Smart Delivery Batching (`DeliveryBatch`):** Dynamically group orders going to the same area to lower delivery fees for customers. Contains flexible variables like `baseFee`, `discountedFee`, and custom expiration times.
- 🍔 **Restaurant & Menu Management:** Detailed models to structure `Restaurant` listings and hierarchy-based `MenuItem` profiles with weekly sales metrics.
- 💳 **Advanced Ordering Pipeline:** Handle order creation, order tracking (`OrderStatus`), itemized order quantities (`OrderItem`), and automatic calculations of final delivery fees.
- 🗺️ **Geographical Structure:** Structured `City` and `Area` relationships, as well as a direct pricing matrix (`DeliveryRate`) to calculate delivery costs from one area to another.
- 👤 **Role-Based Authentication:** Dynamic user roles (`customer`, `driver`, `admin`) with support for guest profiles, device registrations, and verification states.

---

## 🛠️ Tech Stack

- **Framework:** [NestJS](https://nestjs.com/)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Database ORM:** [Prisma](https://www.prisma.io/)
- **Database Engine:** PostgreSQL
- **Security & Auth:** Passport JWT & custom auth guards

---

## 📂 Project Structure

```bash
src/
├── areas/            # City and Area management
├── auth/             # Passport-JWT configuration & logic
├── batches/          # Smart delivery batching operations
├── common/           # Decorators, filters, interceptors, and utilities
├── dashboard/        # Admin and analytics endpoints
├── delivery-terms/   # Business logic for delivery pricing and rules
├── middleware/       # Custom request processing middlewares
├── orders/           # Ordering lifecycle, items, and status changes
├── otp/              # Phone verification and OTP systems
├── prisma/           # Database module connection wrapping
├── restaurants/      # Restaurant profiles and menu structures
└── users/            # Customer, driver, and admin profiles
```

---

## 💾 Database Schema Summary

The database uses PostgreSQL with the following core entities:

| Model Name | Description |
| :--- | :--- |
| **`User`** | System users representing customers, drivers, or admins, supporting device tracking and verification. |
| **`Restaurant`** | Food provider profiles associated with local areas. |
| **`MenuItem`** | Dishes or items offered by restaurants, complete with pricing, sales counts, and availability. |
| **`DeliveryBatch`**| Active delivery groupings that optimize delivery routes and lower shipping fees. |
| **`Order`** | Main checkout record capturing order position, paid delivery fees, and order status. |
| **`OrderItem`** | Junction table mapping orders to menu items with explicit quantity and snapshot pricing. |
| **`DeliveryRate`** | Price matrix mapping delivery costs between two custom areas (`fromAreaId` -> `toAreaId`). |

---

## 🚀 Getting Started

### Prerequisites

Ensure you have **Node.js** (v18+) and **npm** installed on your system.

### 1. Installation

Clone the repository and install the dependencies:

```bash
cd wasil-api
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://admin:secret@localhost:5432/wasil"
JWT_SECRET="your-secure-jwt-key"
```

### 3. Database Migration & Seeding

Sync your database schema with Prisma and seed initial data:

```bash
# Apply Prisma migrations
npx prisma migrate dev

# Generate Prisma Client
npx prisma generate

# (Optional) Seed the database
npx prisma db seed
```

### 4. Running the Application

```bash
# Development mode
npm run start:dev

# Production mode build & start
npm run build
npm run start:prod
```

### 5. Running Tests

```bash
# Run all unit tests
npm run test

# Run e2e tests
npm run test:e2e
```

---

## 📄 License

This project is proprietary and confidential. All rights reserved.
