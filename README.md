# RaftFood Frontend

## Overview

RaftFood Frontend is a modern food ordering web application built using **React**, **TypeScript**, and **Vite**. It communicates with the backend using REST APIs and provides real-time order tracking through Socket.IO.

## Tech Stack

* React
* TypeScript
* Vite
* React Router
* React Query (TanStack Query)
* Zustand
* Axios
* Socket.IO Client
* React Hook Form
* Zod

---

## Features

* User Authentication
* Menu Browsing
* Search & Category Filter
* Shopping Cart
* Checkout
* Order History
* Live Order Tracking
* Admin Dashboard Features
* Responsive Design

---

## Project Structure

```
src/
│
├── api/            # API endpoints
├── components/     # Reusable UI components
├── hooks/          # React Query hooks
├── lib/            # Axios, Socket, Config
├── pages/          # Application pages
├── stores/         # Zustand stores
├── types/          # TypeScript interfaces
├── App.tsx
└── main.tsx
```

---

## Installation

```bash
git clone <frontend-url>

npm install
```

---

## Environment Variables

Create a `.env` file.

Example:

```env
VITE_API_URL=http://localhost:4000

VITE_SOCKET_URL=http://localhost:4000
```

---

## Run the Project

Development

```bash
npm run dev
```

Production Build

```bash
npm run build
```

Preview Production Build

```bash
npm run preview
```

---

## Available Pages

* Login
* Register
* Menu
* Checkout
* Orders
* Order Tracking

---

## State Management

* Zustand for global state
* React Query for server state and caching

---

## Real-Time Updates

Socket.IO is used to receive live order status updates without refreshing the page.

---

## Backend Dependency

The frontend communicates with the backend REST API.

Default Development URL:

```
http://localhost:4000/api/v1
```

---

## License

This project is intended for learning and demonstration purposes.
