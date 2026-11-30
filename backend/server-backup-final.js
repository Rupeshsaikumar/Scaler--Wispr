
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- MIDDLEWARE ----------
app.use(cors());
app.use(express.json());

// ---------- DATABASE ----------
const dbPath =
  process.env.DB_PATH || path.join(__dirname, "data", "vyapari.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    note TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT DEFAULT 'pcs',
    price REAL DEFAULT 0,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// ---------- DEMO DATA ----------
if (db.prepare("SELECT COUNT(*) AS count FROM customers").get().count === 0) {
  const addCustomer = db.prepare(
    "INSERT INTO customers (name, phone) VALUES (?, ?)"
  );

  addCustomer.run("Ramesh", "9876543210");
  addCustomer.run("Suresh", "9876501234");
  addCustomer.run("Lakshmi", "9876512345");

  const addTransaction = db.prepare(`
    INSERT INTO transactions (customer_id, type, amount, note)
    VALUES (?, ?, ?, ?)
  `);

  addTransaction.run(1, "CREDIT", 500, "Opening balance");
  addTransaction.run(2, "CREDIT", 300, "Opening balance");
}

if (db.prepare("SELECT COUNT(*) AS count FROM inventory").get().count === 0) {
  const addProduct = db.prepare(`
    INSERT INTO inventory (name, quantity, unit, price)
    VALUES (?, ?, ?, ?)
  `);

  addProduct.run("Rice", 50, "kg", 55);
  addProduct.run("Toor Dal", 20, "kg", 150);
  addProduct.run("Cooking Oil", 15, "litre", 140);
  addProduct.run("Sugar", 25, "kg", 45);
  addProduct.run("Milk", 30, "packets", 28);
}

// ---------- HELPER FUNCTIONS ----------
function getCustomerBalance(customerId) {
  const result = db.prepare(`
    SELECT
      COALESCE(SUM(
        CASE WHEN type = 'CREDIT' THEN amount ELSE 0 END
      ), 0)
      -
      COALESCE(SUM(
        CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END
      ), 0) AS balance
    FROM transactions
    WHERE customer_id = ?
  `).get(customerId);

  return Number(result.balance);
}

function findCustomer(name) {
  return db.prepare(
    "SELECT * FROM customers WHERE name = ? COLLATE NOCASE"
  ).get(name);
}

function customerDetails(customer) {
  return {
    ...customer,
    balance: getCustomerBalance(customer.id)
  };
}

// ---------- VOICE COMMAND PARSER ----------
function parseVoiceCommand(command) {
  const text = String(command || "").trim();

  if (!text) {
    return {
      success: false,
      message: "Please speak a command."
    };
  }

  // Inventory commands
  const inventoryMatch = text.match(
    /(?:stock|inventory|స్టాక్|సరుకు)\s+(.+?)\s+(?:add\s+)?(\d+(?:\.\d+)?)/i
  );

  if (inventoryMatch) {
    return {
      success: true,
      action: "INVENTORY_ADD",
      productName: inventoryMatch[1].trim(),
      quantity: Number(inventoryMatch[2])
    };
  }

  // Amount detection
  const amountMatch = text.match(/\d+(?:\.\d+)?/);

  if (!amountMatch) {
    return {
      success: false,
      message: "Amount not detected. Please mention amount in numbers."
    };
  }

  const amount = Number(amountMatch[0]);

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      success: false,
      message: "Please provide a valid amount."
    };
  }

  // Payment detection
  const isPayment =
    /paid|payment|received|deposit|చెల్లించ|కట్టాడు|కట్టింది|ఇచ్చాడు|జమ/i.test(text);

  // Customer name detection
  let customerName = "";

  const englishMatch = text.match(
    /([a-zA-Z]+)\s+(?:account|khata)/i
  );

  if (englishMatch) {
    customerName = englishMatch[1];
  }

  if (!customerName) {
    const teluguMatch = text.match(
      /([\u0C00-\u0C7F]+)\s+(?:ఖాతాలో|ఖాతాకు|ఖాతా|కి)/
    );

    if (teluguMatch) {
      customerName = teluguMatch[1];
    }
  }

  if (!customerName) {
    return {
      success: false,
      message: "Customer name not detected. Please speak the name clearly."
    };
  }

  return {
    success: true,
    action: isPayment ? "PAYMENT" : "CREDIT",
    customerName,
    amount
  };
}

// ---------- HOME ----------
app.use(express.static(path.join(__dirname, "frontend", "dist")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"));
});

// ---------- HEALTH CHECK ----------
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: "connected"
  });
});

// ---------- DASHBOARD ----------
app.get("/api/dashboard", (req, res) => {
  const customers = db.prepare(
    "SELECT COUNT(*) AS count FROM customers"
  ).get().count;

  const products = db.prepare(
    "SELECT COUNT(*) AS count FROM inventory"
  ).get().count;

  const totalCredit = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM transactions
    WHERE type = 'CREDIT'
  `).get().total;

  const totalPayments = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM transactions
    WHERE type = 'PAYMENT'
  `).get().total;

  const recentTransactions = db.prepare(`
    SELECT
      transactions.id,
      transactions.type,
      transactions.amount,
      transactions.note,
      transactions.created_at,
      customers.name AS customerName
    FROM transactions
    JOIN customers
      ON customers.id = transactions.customer_id
    ORDER BY transactions.id DESC
    LIMIT 10
  `).all();

  res.json({
    customers,
    products,
    totalCredit: Number(totalCredit),
    totalPayments: Number(totalPayments),
    outstanding: Number(totalCredit) - Number(totalPayments),
    recentTransactions
  });
});

// ---------- CUSTOMER LIST ----------
app.get("/api/customers", (req, res) => {
  const customers = db.prepare(
    "SELECT * FROM customers ORDER BY name"
  ).all();

  res.json(customers.map(customerDetails));
});

// ---------- ADD CUSTOMER ----------
app.post("/api/customers", (req, res) => {
  const { name, phone = "" } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({
      message: "Customer name is required."
    });
  }

  try {
    const result = db.prepare(`
      INSERT INTO customers (name, phone)
      VALUES (?, ?)
    `).run(String(name).trim(), String(phone));

    const customer = db.prepare(
      "SELECT * FROM customers WHERE id = ?"
    ).get(result.lastInsertRowid);

    return res.status(201).json(customerDetails(customer));
  } catch (error) {
    return res.status(409).json({
      message: "Customer already exists."
    });
  }
});

// ---------- TRANSACTION LIST ----------
app.get("/api/transactions", (req, res) => {
  const transactions = db.prepare(`
    SELECT
      transactions.id,
      transactions.type,
      transactions.amount,
      transactions.note,
      transactions.created_at,
      customers.name AS customerName
    FROM transactions
    JOIN customers
      ON customers.id = transactions.customer_id
    ORDER BY transactions.id DESC
    LIMIT 100
  `).all();

  res.json(transactions);
});

// ---------- ADD CREDIT OR PAYMENT ----------
app.post("/api/transactions", (req, res) => {
  const {
    customerName,
    type,
    amount,
    note = ""
  } = req.body;

  if (!customerName) {
    return res.status(400).json({
      message: "Customer name is required."
    });
  }

  if (!["CREDIT", "PAYMENT"].includes(type)) {
    return res.status(400).json({
      message: "Invalid transaction type."
    });
  }

  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    return res.status(400).json({
      message: "Enter a valid positive amount."
    });
  }

  const customer = findCustomer(String(customerName).trim());

  if (!customer) {
    return res.status(404).json({
      message: "Customer not found. Add customer first."
    });
  }

  const currentBalance = getCustomerBalance(customer.id);

  if (type === "PAYMENT" && value > currentBalance) {
    return res.status(400).json({
      message: "Payment exceeds the customer's outstanding balance.",
      balance: currentBalance
    });
  }

  const result = db.prepare(`
    INSERT INTO transactions
    (customer_id, type, amount, note)
    VALUES (?, ?, ?, ?)
  `).run(customer.id, type, value, String(note));

  return res.status(201).json({
    message: "Transaction saved successfully.",
    transactionId: result.lastInsertRowid,
    customerName: customer.name,
    type,
    amount: value,
    balance: getCustomerBalance(customer.id)
  });
});

// ---------- INVENTORY LIST ----------
app.get("/api/inventory", (req, res) => {
  const products = db.prepare(
    "SELECT * FROM inventory ORDER BY name"
  ).all();

  res.json(products);
});

// ---------- ADD OR UPDATE INVENTORY ----------
app.post("/api/inventory", (req, res) => {
  const {
    name,
    quantity,
    unit = "pcs",
    price = 0
  } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({
      message: "Product name is required."
    });
  }

  const qty = Number(quantity);
  const productPrice = Number(price);

  if (!Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({
      message: "Quantity must be greater than zero."
    });
  }

  if (!Number.isFinite(productPrice) || productPrice < 0) {
    return res.status(400).json({
      message: "Invalid product price."
    });
  }

  const productName = String(name).trim();

  const existing = db.prepare(
    "SELECT * FROM inventory WHERE name = ? COLLATE NOCASE"
  ).get(productName);

  if (existing) {
    db.prepare(`
      UPDATE inventory
      SET quantity = quantity + ?,
          price = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(qty, productPrice, existing.id);
  } else {
    db.prepare(`
      INSERT INTO inventory (name, quantity, unit, price)
      VALUES (?, ?, ?, ?)
    `).run(productName, qty, String(unit), productPrice);
  }

  const product = db.prepare(
    "SELECT * FROM inventory WHERE name = ? COLLATE NOCASE"
  ).get(productName);

  return res.status(201).json({
    message: "Inventory updated successfully.",
    product
  });
});

// ---------- VOICE COMMAND PARSE ----------
app.post("/api/voice/parse", (req, res) => {
  const result = parseVoiceCommand(req.body.command);
  res.json(result);
});

// ---------- 404 HANDLER ----------
app.use((req, res) => {
  res.status(404).json({
    message: "API route not found."
  });
});

// ---------- ERROR HANDLER ----------
app.use((error, req, res, next) => {
  console.error("Server error:", error.message);

  res.status(500).json({
    message: "Internal server error."
  });
});

// ---------- START SERVER ----------
app.listen(PORT, "0.0.0.0", () => {
  console.log("----------------------------------");
  console.log("       VOICE VYAPARI API");
  console.log("----------------------------------");
  console.log(`Server running on port ${PORT}`);
  console.log("Database connected successfully");
  console.log("API key required: NO");
});



