const express = require('express');
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const port = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'mi-secreto-jwt-desarrollo';

const DATA_DIR = path.join(__dirname, 'data');
const TAREAS_FILE = path.join(DATA_DIR, 'tareas.json');
const USUARIOS_FILE = path.join(DATA_DIR, 'usuarios.json');

// ============ MIDDLEWARE ============
app.use(express.static(__dirname));
app.use(express.json());
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// ============ FUNCIONES AUXILIARES ============
async function readJSON(filePath) {
    try {
        const content = await fs.readFile(filePath, 'utf8');
        return JSON.parse(content || '[]');
    } catch (err) {
        if (err.code === 'ENOENT') return [];
        throw err;
    }
}

async function writeJSON(filePath, data) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function ensureDataFiles() {
    try { await fs.access(TAREAS_FILE); } 
    catch { await writeJSON(TAREAS_FILE, []); }
    try { await fs.access(USUARIOS_FILE); } 
    catch { await writeJSON(USUARIOS_FILE, []); }
}

// ============ MIDDLEWARE DE AUTENTICACIÓN ============
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        return res.status(401).json({ error: 'Token no proporcionado' });
    }
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return res.status(401).json({ error: 'Formato de token inválido' });
    }
    
    const token = parts[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Token inválido o expirado' });
        req.user = decoded;
        next();
    });
}

// ============ VALIDACIÓN ============
function validateTarea(req, res, next) {
    const { titulo, completada } = req.body;
    if (titulo !== undefined && (typeof titulo !== 'string' || titulo.trim().length === 0)) {
        return res.status(400).json({ error: 'El titulo debe ser texto no vacío' });
    }
    if (completada !== undefined && typeof completada !== 'boolean') {
        return res.status(400).json({ error: 'Completada debe ser booleano' });
    }
    next();
}

// ============ AUTENTICACIÓN ============
app.post('/register', async (req, res, next) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'username y password requeridos' });
        }
        if (typeof username !== 'string' || username.trim().length < 3) {
            return res.status(400).json({ error: 'Username debe tener al menos 3 caracteres' });
        }
        if (typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ error: 'Contraseña debe tener al menos 6 caracteres' });
        }

        const usuarios = await readJSON(USUARIOS_FILE);
        if (usuarios.find(u => u.username === username)) {
            return res.status(409).json({ error: 'Usuario ya existe' });
        }

        const hash = await bcryptjs.hash(password, 10);
        const nuevo = { id: Date.now(), username, passwordHash: hash };
        usuarios.push(nuevo);
        await writeJSON(USUARIOS_FILE, usuarios);

        const token = jwt.sign({ id: nuevo.id, username }, JWT_SECRET, { expiresIn: '24h' });
        res.status(201).json({ mensaje: 'Usuario registrado', token, usuario: { id: nuevo.id, username } });
    } catch (err) {
        next(err);
    }
});

app.post('/login', async (req, res, next) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'username y password requeridos' });
        }

        const usuarios = await readJSON(USUARIOS_FILE);
        const user = usuarios.find(u => u.username === username);
        if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });

        const match = await bcryptjs.compare(password, user.passwordHash);
        if (!match) return res.status(401).json({ error: 'Credenciales inválidas' });

        const token = jwt.sign({ id: user.id, username }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ mensaje: 'Login exitoso', token, usuario: { id: user.id, username } });
    } catch (err) {
        next(err);
    }
});

// ============ CRUD TAREAS ============
app.get('/tareas', async (req, res, next) => {
    try {
        const tareas = await readJSON(TAREAS_FILE);
        res.json(tareas);
    } catch (err) {
        next(err);
    }
});

app.get('/tareas/:id', async (req, res, next) => {
    try {
        const tareas = await readJSON(TAREAS_FILE);
        const tarea = tareas.find(t => String(t.id) === String(req.params.id));
        if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
        res.json(tarea);
    } catch (err) {
        next(err);
    }
});

app.post('/tareas', verifyToken, validateTarea, async (req, res, next) => {
    try {
        const { titulo, completada } = req.body;
        if (!titulo || titulo.trim().length === 0) {
            return res.status(400).json({ error: 'El titulo es requerido' });
        }

        const tareas = await readJSON(TAREAS_FILE);
        const nueva = {
            id: Date.now(),
            titulo: titulo.trim(),
            completada: !!completada,
            creadoPor: req.user.username
        };
        tareas.push(nueva);
        await writeJSON(TAREAS_FILE, tareas);
        res.status(201).json({ mensaje: 'Tarea creada', tarea: nueva });
    } catch (err) {
        next(err);
    }
});

app.put('/tareas/:id', verifyToken, validateTarea, async (req, res, next) => {
    try {
        const { titulo, completada } = req.body;
        if (titulo === undefined && completada === undefined) {
            return res.status(400).json({ error: 'Proporcione al menos un campo para actualizar' });
        }

        const tareas = await readJSON(TAREAS_FILE);
        const idx = tareas.findIndex(t => String(t.id) === String(req.params.id));
        if (idx === -1) return res.status(404).json({ error: 'Tarea no encontrada' });

        if (titulo !== undefined) tareas[idx].titulo = titulo.trim();
        if (completada !== undefined) tareas[idx].completada = !!completada;

        await writeJSON(TAREAS_FILE, tareas);
        res.json({ mensaje: 'Tarea actualizada', tarea: tareas[idx] });
    } catch (err) {
        next(err);
    }
});

app.delete('/tareas/:id', verifyToken, async (req, res, next) => {
    try {
        const tareas = await readJSON(TAREAS_FILE);
        const idx = tareas.findIndex(t => String(t.id) === String(req.params.id));
        if (idx === -1) return res.status(404).json({ error: 'Tarea no encontrada' });
        
        const [eliminada] = tareas.splice(idx, 1);
        await writeJSON(TAREAS_FILE, tareas);
        res.json({ mensaje: 'Tarea eliminada', tarea: eliminada });
    } catch (err) {
        next(err);
    }
});

// ============ MANEJO DE ERRORES ============
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada', ruta: req.path });
});

app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    
    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: 'JSON inválido' });
    }
    
    res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor' });
});

// ============ INICIAR SERVIDOR ============
ensureDataFiles().then(() => {
    app.listen(port, () => {
        console.log(`Servidor en http://localhost:${port}`);
        console.log(`Rutas:\n`);
        console.log(`  POST   /register       (Registrar usuario)`);
        console.log(`  POST   /login          (Iniciar sesión)`);
        console.log(`  GET    /tareas         (Obtener todas)`);
        console.log(`  GET    /tareas/:id     (Obtener por ID)`);
        console.log(`  POST   /tareas         (Crear) [Token requerido]`);
        console.log(`  PUT    /tareas/:id     (Actualizar) [Token requerido]`);
        console.log(`  DELETE /tareas/:id     (Eliminar) [Token requerido]\n`);
    });
}).catch(err => {
    console.error('Error al inicializar:', err.message);
    process.exit(1);
});
