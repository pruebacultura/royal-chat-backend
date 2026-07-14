const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración de Seguridad: Solo permitimos que tu web acceda al servidor
app.use(cors());
app.use(express.json());

// Crear y conectar la base de datos SQLite
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Error al abrir la base de datos SQLite:", err.message);
    } else {
        console.log("Conectado a la base de datos SQLite en: " + dbPath);
        // Crear tabla de mensajes si no existe
        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender TEXT,
            payload TEXT,
            time TEXT
        )`);
    }
});

// Contraseña única requerida para interactuar con la API
const PASS_REQ = "123456789!";

// --- RUTAS DE NUESTRO API ---

// 1. Obtener mensajes (Solo si se envía la contraseña correcta por seguridad)
app.get('/api/messages', (req, res) => {
    const password = req.headers['authorization'];
    if (password !== PASS_REQ) {
        return res.status(401).json({ error: "No autorizado" });
    }

    db.all("SELECT sender, payload, time FROM messages ORDER BY id ASC", [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

// 2. Guardar un nuevo mensaje
app.post('/api/messages', (req, res) => {
    const password = req.headers['authorization'];
    const { sender, payload, time } = req.body;

    if (password !== PASS_REQ) {
        return res.status(401).json({ error: "No autorizado" });
    }

    if (!sender || !payload || !time) {
        return res.status(400).json({ error: "Datos incompletos" });
    }

    const stmt = db.prepare("INSERT INTO messages (sender, payload, time) VALUES (?, ?, ?)");
    stmt.run(sender, payload, time, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ success: true, id: this.lastID });
    });
    stmt.finalize();
});

// 3. Vaciar el chat
app.delete('/api/messages', (req, res) => {
    const password = req.headers['authorization'];
    if (password !== PASS_REQ) {
        return res.status(401).json({ error: "No autorizado" });
    }

    db.run("DELETE FROM messages", [], (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ success: true, message: "Historial vaciado" });
    });
});

// Arrancar servidor
app.listen(PORT, () => {
    console.log(`Servidor activo en el puerto ${PORT}`);
});