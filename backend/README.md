
# Voice Vyapari 🇮🇳

### Your Voice-First Digital Khata & Inventory Assistant

Voice Vyapari is a voice-first business assistant designed for Indian local shopkeepers. It helps merchants manage customer credit (Udhari), payments, and shop inventory through a simple interface.

## Problem

Small shop owners still depend on paper notebooks to track customer balances, payments, and stock. Manual records can cause calculation mistakes, lost entries, and customer disputes.

## Solution

Voice Vyapari aims to make daily shop operations easier through regional-language voice commands and a digital ledger.

## Core Features

- Customer management
- Digital Khata ledger
- Credit and payment tracking
- Automatic outstanding balance calculation
- Inventory management
- Transaction history
- Voice command parsing
- SQLite database
- No mandatory external AI API key for backend startup

## Technology Stack

- Backend: Node.js and Express
- Database: SQLite with better-sqlite3
- Frontend: Web interface (prototype)
- Voice: Browser speech recognition where supported
- Deployment: Docker and Docker Compose

## Project Structure

```text
Voice-Vyapari/
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   ├── Dockerfile
│   └── data/
├── frontend/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Requirements

- Docker Desktop
- Docker Compose

## Run with Docker

Clone the repository:

```bash
git clone YOUR_PUBLIC_GITHUB_REPOSITORY_URL
cd Voice-Vyapari
```

Start the application:

```bash
docker compose up --build
```

Backend API:

http://localhost:5000

Health check:

http://localhost:5000/api/health

## Run Backend Locally

```bash
cd backend
npm install
npm start
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | API status |
| GET | /api/health | Health check |
| GET | /api/dashboard | Dashboard statistics |
| GET | /api/customers | Customer list |
| POST | /api/customers | Add customer |
| GET | /api/transactions | Transaction history |
| POST | /api/transactions | Add credit/payment |
| GET | /api/inventory | Inventory list |
| POST | /api/inventory | Update inventory |
| POST | /api/voice/parse | Parse voice command |

## Safe Startup

The backend does not require an OpenAI or Google API key to start.

External AI integrations can be added later through environment variables. The prototype uses local database operations.

## Target Users

- Kirana shop owners
- Medical and pharmacy stores
- Fancy and general stores
- Small independent retailers across India

## Hackathon

Build for Bharat – Scaler x Wispr Flow Hackathon

Theme: Livelihoods and Small Business

## Future Scope

- Better Telugu and multilingual speech understanding
- WhatsApp payment receipts
- Advanced voice confirmations
- Low-stock alerts
- Multi-shop support

## License

MIT License
