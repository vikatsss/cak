const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// SERVING STATIC FILES (New Structure)
// Before, it was '../'. Now files are in 'public' at the root level relative to where we run node (c:\gra)
// BUT server.js is in 'server' folder.
// Let's assume user runs `node server/server.js` from `c:\gra`
app.use(express.static(path.join(__dirname, '../public')));
app.use('/server', express.static(path.join(__dirname, '/'))); // Access server/admin.html via /server/admin.html

// Database Setup
const db = new sqlite3.Database('./coupons.db', (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Update schema: add phone and expires_at
        db.run(`CREATE TABLE IF NOT EXISTS coupons (
            code TEXT PRIMARY KEY, 
            status TEXT, 
            phone TEXT,
            created_at DATETIME,
            expires_at DATETIME
        )`, (err) => {
            if (err) {
                console.error('Error creating table', err.message);
            }
        });
    }
});

// Helper Code Generator
function generateCouponCode() {
    return 'CANDY-' + Math.random().toString(36).substr(2, 6).toUpperCase();
}

// --- API Endpoints ---

// 1. Generate Coupon (Win)
app.post('/api/win', (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: "Phone number is required" });

    const code = generateCouponCode();
    // Expiration: 48 hours from now
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    const stmt = db.prepare("INSERT INTO coupons (code, status, phone, created_at, expires_at) VALUES (?, ?, ?, datetime('now'), ?)");

    stmt.run(code, "ACTIVE", phone, expiresAt, function (err) {
        if (err) {
            console.error(err.message);
            res.status(500).json({ error: "Database error" });
        } else {
            res.json({
                code: code,
                phone: phone,
                expires_at: expiresAt,
                message: "Gratulacje! Oto Twój kod."
            });
        }
    });
    stmt.finalize();
});

// 2. Redeem Coupon (Admin)
app.post('/api/redeem', (req, res) => {
    const { code } = req.body;
    const password = req.get('X-Admin-Password');

    const ADMIN_PASSWORD = "CANDY_BOSS";

    if (password !== ADMIN_PASSWORD) {
        return res.status(403).json({ error: "Nieprawidłowe hasło!" });
    }

    if (!code) {
        return res.status(400).json({ error: "Code is required" });
    }

    db.get("SELECT status, phone, expires_at FROM coupons WHERE code = ?", [code], (err, row) => {
        if (err) return res.status(500).json({ error: "Server error" });
        if (!row) return res.status(404).json({ error: "Kod nie istnieje!" });

        if (row.status === 'USED') {
            return res.json({ success: false, message: "Kod został już wykorzystany!" });
        }

        // Check Expiration
        const now = new Date();
        const expiry = new Date(row.expires_at);
        if (now > expiry) {
            return res.json({ success: false, message: "Kod wygasł! (Minęły 48h)" });
        }

        // Redeem
        db.run("UPDATE coupons SET status = 'USED' WHERE code = ?", [code], function (err) {
            if (err) return res.status(500).json({ error: "Update failed" });
            res.json({
                success: true,
                message: `Kod poprawny! (Przypisany do: ${row.phone}). Rabat przyznany.`
            });
        });
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n=== SERWER DZIAŁA ===`);
    console.log(`Lokalnie: http://localhost:${PORT}`);

    // Show Network IP
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                console.log(`W SIECI (TELEFON): http://${net.address}:${PORT}`);
                console.log(`PANEL ADMINA:    http://${net.address}:${PORT}/server/admin.html`);
            }
        }
    }
    console.log(`\nLOKALNIE (Ty):     http://localhost:${PORT}`);
    console.log(`=====================\n`);
});
