
import React, { useEffect, useState } from "react";
import {
  Mic, MicOff, Store, Wallet, Users, Package,
  TrendingUp, ArrowDownCircle, ArrowUpCircle,
  Plus, Search, Volume2, RefreshCw, CheckCircle,
  AlertCircle, ShoppingBag
} from "lucide-react";

const API = "/api";

export default function App() {
    const [dashboard, setDashboard] = useState({
  customers: 0,
  products: 0,
  totalCredit: 0,
  totalPayments: 0,
  outstanding: 0
});
  

  const [customers, setCustomers] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [command, setCommand] = useState("");
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("dashboard");
  const [search, setSearch] = useState("");

  const loadData = async () => {
    try {
      const [d, c, i] = await Promise.all([
        fetch(`${API}/dashboard`),
        fetch(`${API}/customers`),
        fetch(`${API}/inventory`)
      ]);

      if (!d.ok || !c.ok || !i.ok) throw new Error("Server error");

      setDashboard(await d.json());
      setCustomers(await c.json());
      setInventory(await i.json());
    } catch {
      setMessage("Backend connect avvaledu. Server running undho check cheyyi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const speak = (text) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "te-IN";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMessage("Voice recognition ee browser lo support avvatledu. Text command type cheyyi.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "te-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListening(true);
      setMessage("Listening... Mee command cheppandi.");
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setCommand(transcript);
      setListening(false);
      setMessage("Voice command received. Process cheyyadaniki click cheyyi.");
    };

    recognition.onerror = () => {
      setListening(false);
      setMessage("Voice recognition issue. Malli try cheyyi or type cheyyi.");
    };

    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const processCommand = async () => {
    if (!command.trim()) {
      setMessage("Mundhu oka command enter cheyyi buddy.");
      return;
    }

    try {
      const response = await fetch(`${API}/voice/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command })
      });

      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Command failed");

      if (!result.success || !result.action) {
        setMessage(result.message || "Command ardham kaaledu. Malli try cheyyi.");
        setPending(null);
        return;
      }

      setPending(result);
      setMessage("Command understand ayyindi. Details verify chesi confirm cheyyi.");
      speak("Mee command ardham ayyindi. Details check chesi confirm cheyyandi.");
    } catch (error) {
      setMessage(error.message || "Command process cheyyalekapoyanu.");
    }
  };

  const confirmCommand = async () => {
    if (!pending) return;

    try {
        const {
            action,
            customerName,
            amount,
            productName,
            quantity
        } = pending;


      let response;

      if (action === "CREDIT" || action === "PAYMENT") {
        response = await fetch(`${API}/transactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: customerName,
            amount: Number(amount),
            type: action,
            note: "Voice Vyapari voice command"
          })
        });
      } else if (action === "INVENTORY_ADD") {
        response = await fetch(`${API}/inventory`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: productName,
            quantity: Number(quantity),
            unit: "kg",
            price: 0
        })
        });
      } else {
        setMessage("Ee action inka support cheyyadam ledu.");
        return;
      }

      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Save failed");

      setPending(null);
      setCommand("");
      setMessage("Successfully save ayyindi!");
      speak("Successfully save ayyindi.");
      await loadData();
    } catch (error) {
      setMessage(error.message || "Save cheyyadam lo problem vachindi.");
    }
  };

  const filteredCustomers = customers.filter((customer) =>
    (customer.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Store size={25} /></div>
          <div>
            <h2>Voice Vyapari</h2>
            <span>SMART SHOP ASSISTANT</span>
          </div>
        </div>

        <div className="shop-label">SHOP MANAGEMENT</div>

        {[
          ["dashboard", "Dashboard", TrendingUp],
          ["customers", "Khata / Customers", Users],
          ["inventory", "Inventory", Package]
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            className={`nav-button ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="status-dot" />
          <span>Voice assistant ready</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR DIGITAL SHOP PARTNER</p>
            <h1>
              {tab === "dashboard" ? "Shop Dashboard" :
               tab === "customers" ? "Customer Khata" : "Inventory Management"}
            </h1>
          </div>
          <button className="refresh-button" onClick={loadData}>
            <RefreshCw size={17} /> Refresh
          </button>
        </header>

        <section className="voice-card">
          <div className="voice-heading">
            <div>
              <span className="voice-tag">TELUGU VOICE ASSISTANT</span>
              <h2>మీ షాప్‌ను మీ మాటతో నిర్వహించండి</h2>
              <p>Speak naturally. Manage khata, payments and stock.</p>
            </div>
            <div className="voice-symbol"><Volume2 size={28} /></div>
          </div>

          <div className="voice-controls">
            <button
              className={`mic-button ${listening ? "recording" : ""}`}
              onClick={startListening}
              aria-label="Start voice recognition"
            >
              {listening ? <MicOff size={25} /> : <Mic size={25} />}
              {listening ? "Listening..." : "Speak Command"}
            </button>

            <input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && processCommand()}
              placeholder="లేదా ఇక్కడ మీ command type చేయండి..."
            />

            <button className="process-button" onClick={processCommand}>
              Process
            </button>
          </div>

          <div className="examples">
            <span>Try:</span>
            <button onClick={() => setCommand("Ramesh account 200 credit")}>
              Ramesh account 200 credit
            </button>
            <button onClick={() => setCommand("Ramesh account 200 payment")}>
              Ramesh account 200 payment
            </button>
          </div>

          {message && (
            <div className="message">
              <AlertCircle size={17} /> {message}
            </div>
          )}

          {pending && (
            <div className="confirmation">
              <div>
                <CheckCircle size={20} />
                <strong>Confirm transaction</strong>
              </div>
              <p>Action: {pending.action}</p>
              {pending.customerName && <p>Customer: {pending.customerName}</p>}
              {pending.amount && <p>Amount: {money(pending.amount)}</p>}
              {pending.productName && <p>Product: {pending.productName}</p>}
              {pending.quantity && <p>Quantity: {pending.quantity}</p>}
              <div className="confirm-actions">
                <button onClick={confirmCommand}>Confirm & Save</button>
                <button onClick={() => setPending(null)}>Cancel</button>
              </div>
            </div>
          )}
        </section>

        {tab === "dashboard" && (
          <>
            <div className="section-heading">
              <div>
                <h2>Business Overview</h2>
                <p>Your shop activity at a glance</p>
              </div>
              <span className="live-label">LIVE DATA</span>
            </div>
            <div className="stats-grid">
                <StatCard icon={Users} label="Total Customers"
                value={dashboard.customers} color="blue" />
                <StatCard icon={Wallet} label="Total Udhar"
                value={money(dashboard.totalCredit)} color="orange" />
                <StatCard icon={ArrowDownCircle} label="Payments Received"
                value={money(dashboard.totalPayments)} color="green" />
                <StatCard icon={Package} label="Inventory Items"
                value={dashboard.products} color="purple" />
                </div> 

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent Transactions</h2>
                  <p>Latest customer credit and payment activity</p>
                </div>
                <button onClick={() => setTab("customers")}>View Customers</button>
              </div>

              {loading ? <p className="empty">Loading shop data...</p> :
                dashboard.recentTransactions?.length ? (
                  <div className="transaction-list">
                    {dashboard.recentTransactions.map((item, index) => (
                      <div className="transaction-row" key={item.id || index}>
                        <div className={`transaction-icon ${item.type === "PAYMENT" ? "paid" : "credit"}`}>
                          {item.type === "PAYMENT" ?
                            <ArrowDownCircle size={20} /> :
                            <ArrowUpCircle size={20} />}
                        </div>
                        <div className="transaction-info">
                          <strong>{item.customerName}</strong>
                          <span>{item.note || item.type}</span>
                        </div>
                        <strong className={item.type === "PAYMENT" ? "positive" : "negative"}>
                          {item.type === "PAYMENT" ? "+" : "-"}{money(item.amount)}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : <p className="empty">No transactions yet. Try a voice command above.</p>
              }
            </section>
          </>
        )}

        {tab === "customers" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Customer Khata</h2>
                <p>Track customer balances and outstanding credit</p>
              </div>
              <span className="count-pill">{customers.length} customers</span>
            </div>
            <div className="search-box">
              <Search size={18} />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer..." />
            </div>
            {filteredCustomers.map((customer, index) => (
              <div className="customer-row" key={customer.id || index}>
                <div className="avatar">{(customer.name || "?")[0].toUpperCase()}</div>
                <div className="customer-info">
                  <strong>{customer.name}</strong>
                  <span>{customer.phone || "Local customer"}</span>
                </div>
                <div className="balance">
                  <span>Outstanding</span>
                  <strong>{money(customer.balance)}</strong>
                </div>
              </div>
            ))}
            {!filteredCustomers.length && <p className="empty">No customers found.</p>}
          </section>
        )}

        {tab === "inventory" && (
          <section className="panel page-panel">
            <div className="panel-heading">
              <div>
                <h2>Shop Inventory</h2>
                <p>Monitor products and available stock</p>
              </div>
              <span className="count-pill">{inventory.length} products</span>
            </div>
            {inventory.map((item, index) => (
              <div className="inventory-row" key={item.id || index}>
                <div className="product-icon"><ShoppingBag size={20} /></div>
                <div className="customer-info">
                  <strong>{item.productName || item.name}</strong>
                  <span>{money(item.price)} per unit</span>
                </div>
                <div className="balance">
                  <span>Stock</span>
                  <strong>{item.quantity} {item.unit || ""}</strong>
                </div>
              </div>
            ))}
            {!inventory.length && <p className="empty">No inventory available.</p>}
          </section>
        )}

        <footer>
          <strong>Voice Vyapari</strong> · Built for India's local shopkeepers
          <span>Prototype · Telugu-first · Voice-powered</span>
        </footer>
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}><Icon size={21} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
