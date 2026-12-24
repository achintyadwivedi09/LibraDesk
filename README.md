<div align="center">

# 📚 LibraDesk

### A library management system built with Next.js, TypeScript and MySQL

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=nextdotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge)

</div>

---

## 📖 Table of Contents
- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Routes](#-routes)
- [Data Model](#-data-model)
- [Getting Started](#-getting-started)
- [Design System](#-design-system)
- [Project Status](#-project-status)
- [Roadmap](#-roadmap)
- [Author](#-author)

---

## 🔍 Overview
Libraries have to track books, copies, members, loans and reservations, and keeping that by hand gets messy fast. **LibraDesk** brings it into one web app with two areas:

- **Admin area** to manage the catalogue, authors and members, and to review activity.
- **Member area** to search books, borrow and return them, and manage a profile.

It uses the Next.js App Router and talks to MySQL with parameterised SQL through a pooled connection, with no ORM.

---

## ✨ Features

### 🛠 Admin
- **Dashboard:** summary counts for books, copies, members, authors and feedback, plus overdue loans.
- **Book management:** add, edit and delete books, with duplicate ISBN checks.
- **Author management:** add, edit and delete authors, with duplicate name checks.
- **Member management:** view, edit and delete members and their membership type.
- **Feedback review:** read what members have submitted.
- **Safer deletes:** records are checked for linked data before removal.

### 👤 Member
- **Book search** with availability based on active loans.
- **Borrow and return** books.
- **Loans view** for borrowed books.
- **Reservations:** reserve from search, then view or cancel.
- **Wishlist:** save from search, then view or remove.
- **Profile:** update details or delete the account.
- **Feedback:** submit a rating and comments.

### 🌐 General
- Landing page with hero and contact sections.
- Responsive layout with a mobile menu.
- Toast notifications for user actions.

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack in development) |
| Language | TypeScript |
| UI | React 18, Tailwind CSS, Radix UI, shadcn/ui components |
| Icons | Lucide |
| Database | MySQL via `mysql2/promise` |

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[Browser] --> P[Next.js App Router]
    P --> A[Admin pages]
    P --> M[Member pages]
    A --> S[Server-side queries and actions]
    M --> S
    S --> D[db.ts connection pool]
    D --> DB[(MySQL)]
```

**Design decisions**
- **Raw SQL over an ORM:** queries stay visible and easy to reason about.
- **Parameterised queries:** user input is passed separately from SQL text.
- **Connection pooling:** up to 10 connections are reused.
- **Readable errors:** common MySQL failures are turned into helpful messages.

---

## 📁 Project Structure

```text
src/
├── ai/                 # Genkit setup (reserved for future AI features)
├── app/
│   ├── admin/          # Dashboard, books, authors, users, feedback
│   ├── user/           # Dashboard, loans, reservations, wishlist, profile
│   ├── books/search/   # Search and borrow
│   ├── feedback/       # Feedback form
│   └── page.tsx        # Landing page
├── components/
│   ├── shared/         # Header, footer
│   ├── ui/             # Reusable UI components
│   └── welcome/        # Hero, contact
├── hooks/
├── lib/                # Database pool and utilities
└── types/
```

---

## 🧭 Routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/books/search` | Search and borrow books |
| `/feedback` | Submit feedback |
| `/user/dashboard` | Member summary |
| `/user/loans` | Loans and returns |
| `/user/reservations` | Reservations |
| `/user/wishlist` | Wishlist |
| `/user/profile` | Profile settings |
| `/admin/dashboard` | Library summary |
| `/admin/books` | Manage books |
| `/admin/authors` | Manage authors |
| `/admin/users` | Manage members |
| `/admin/feedback` | Review feedback |

---

## 🗄 Data Model

```mermaid
erDiagram
    AUTHOR ||--o{ BOOK : writes
    USER ||--o{ LOAN : takes
    BOOK ||--o{ LOAN : "is lent in"
    USER ||--o{ RESERVATION : makes
    BOOK ||--o{ RESERVATION : "is reserved in"
    USER ||--o{ WISHLIST : saves
    BOOK ||--o{ WISHLIST : "appears in"
    USER ||--o{ FEEDBACK : gives
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.18 or newer
- npm
- A running MySQL server

### 1. Clone and install
```bash
git clone https://github.com/achintyadwivedi09/LibraDesk.git
cd LibraDesk
npm install
```

### 2. Configure environment
Create `.env.local` in the project root:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=library_management_system
```

### 3. Set up the database
```sql
CREATE DATABASE library_management_system;
```
A complete, ready-to-run schema script is not included yet. A draft is in the comments of `src/lib/db.ts`, but its table and column names need to be aligned with the queries first.

### 4. Run
```bash
npm run dev
```
Open `http://localhost:9002`.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript check |

---

## 🎨 Design System
- **Primary:** light blue `#E0F7FA` for a calm feel.
- **Secondary:** soft grey `#F5F5F5` for backgrounds.
- **Accent:** teal `#26A69A` for buttons and links.
- **Style:** minimal layout, line icons and subtle transitions.

---

## 🚧 Project Status
LibraDesk is a work in progress. Current limitations:

- **No authentication yet.** Member pages use a fixed demo user, and admin pages are not protected. Do not deploy with real data.
- The contact form simulates sending and does not deliver email.
- The database schema script is incomplete.

---

## 🗺 Roadmap
- [ ] Complete schema and seed data
- [ ] Login with hashed passwords and role-based access
- [ ] Borrowing limits and overdue fines
- [ ] Real email delivery
- [ ] Screenshots and live demo

---

## 👨‍💻 Author
**Achintya Dwivedi**, B.Tech CSE (Cloud Computing), SRMIST
GitHub: [@achintyadwivedi09](https://github.com/achintyadwivedi09)

<div align="center">

⭐ Star this repo if you found it useful.

</div>
