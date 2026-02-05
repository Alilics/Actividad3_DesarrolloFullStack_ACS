# API de Gestión de Tareas con Node.js, Express y JWT

## 🚀 Instalación

```bash
npm install express jsonwebtoken bcryptjs
```

## ▶️ Ejecución

### Terminal 1: Iniciar el servidor
```bash
node server.js
```

El servidor estará en `http://localhost:3000`

### Terminal 2: Abrir la interfaz web
```bash
# Abre Index.html en tu navegador
# Opción 1: Click derecho > Abrir con navegador
# Opción 2: Arrastra Index.html al navegador
# Opción 3: Usa una extensión como Live Server (VS Code)
```

## 💻 Interfaz Web

La aplicación web integrada incluye:
- ✅ Pantalla de registro e inicio de sesión con JWT
- ✅ Interfaz para crear, editar, completar y eliminar tareas
- ✅ Filtros (Todas, Activas, Completadas)
- ✅ Sincronización en tiempo real con la API
- ✅ Almacenamiento del token en localStorage

### Características
- Registro con validación de contraseñas (mín 6 caracteres)
- Login seguro con JWT (válido 24 horas)
- Descripción opcional para cada tarea
- Visualización del usuario autenticado
- Estadísticas de tareas (Total, Activas, Completadas)
- Interfaz responsiva (mobile-friendly)
- Manejo de errores con mensajes amigables

## 🔐 Autenticación JWT (Uso manual con curl)

### Registro de usuario
```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"password123"}'
```

**Respuesta:**
```json
{
  "mensaje": "Usuario creado exitosamente",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {"id": 1707..., "username": "user1"}
}
```

### Login
```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"password123"}'
```

## 📋 Rutas de Tareas

### Obtener todas las tareas (sin autenticación)
```bash
curl http://localhost:3000/tareas
```

### Crear tarea (requiere token JWT)
```bash
curl -X POST http://localhost:3000/tareas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "titulo": "Comprar leche",
    "descripcion": "Ir al supermercado por leche fresca",
    "completada": false
  }'
```

### Actualizar tarea (requiere token JWT)
```bash
curl -X PUT http://localhost:3000/tareas/1707... \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"completada": true}'
```

### Eliminar tarea (requiere token JWT)
```bash
curl -X DELETE http://localhost:3000/tareas/1707... \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🐛 Debugging

### Mensajes de Log en consola
El servidor registra automáticamente:
- **INFO**: Operaciones exitosas
- **WARN**: Advertencias (credenciales inválidas, usuario duplicado, rutas no encontradas)
- **ERROR**: Errores críticos con ID único (`errorId`)

Formato:
```
[2026-02-04T12:34:56.789Z] [INFO] POST /tareas {"method":"POST","path":"/tareas","statusCode":201,"duration":"45ms"}
[2026-02-04T12:34:57.123Z] [ERROR] Error en /register {"error":"...",stack:"..."}
```

### Debugging en VS Code
1. Abre la pestaña "Run and Debug" (Ctrl+Shift+D)
2. Selecciona "Iniciar servidor con debug"
3. Presiona F5 o el botón de Play
4. Establece breakpoints haciendo clic en el número de línea

### Con Node.js inspect
```bash
node --inspect server.js
```
Luego abre Chrome en `chrome://inspect`

### Debugar JavaScript del navegador
1. Abre el navegador y presiona F12
2. Ve a la pestaña "Console" para ver logs
3. Usa "Network" para ver las solicitudes a la API
4. Usa "Application" > "Storage" > "Local Storage" para ver el token guardado

## ✅ Códigos de Error HTTP

| Código | Significado | Caso |
|--------|-------------|------|
| 200 | OK | Operación exitosa |
| 201 | Created | Recurso creado |
| 400 | Bad Request | JSON inválido, datos faltantes |
| 401 | Unauthorized | Token no proporcionado o expirado |
| 403 | Forbidden | Token inválido |
| 404 | Not Found | Ruta o recurso no existe |
| 409 | Conflict | Usuario ya existe |
| 500 | Internal Server Error | Error del servidor |
| 504 | Gateway Timeout | Operación tardó demasiado |

## 📝 Estructura de respuestas

### Éxito
```json
{
  "mensaje": "Operación exitosa",
  "tarea": {
    "id": 1707...,
    "titulo": "Mi tarea",
    "descripcion": "Descripción",
    "completada": false,
    "creadoPor": "usuario1"
  }
}
```

### Error
```json
{
  "error": "Descripción del error",
  "statusCode": 400,
  "errorId": "1707..",
  "detalles": "Información adicional",
  "mensaje": "Mensaje amigable para el usuario"
}
```

## 🔧 Variables de Entorno

```bash
# Terminal o en el archivo .env
export NODE_ENV=development
export JWT_SECRET=tu-secreto-seguro
```

## 📚 Archivos del Proyecto

```
api-tareas/
├── server.js              # Servidor Node.js con Express
├── Index.html             # Interfaz web de la aplicación
├── Script.js              # Lógica JavaScript (fetch a API)
├── Style.css              # Estilos CSS
├── test-api.js            # (Eliminado) - Usar Index.html en su lugar
├── README.md              # Este archivo
├── .env.example           # Variables de entorno
├── .vscode/
│   └── launch.json        # Configuración de debugging
└── data/
    ├── tareas.json        # Almacenamiento persistente de tareas
    └── usuarios.json      # Almacenamiento persistente de usuarios
```

## 🎯 Funcionalidades implementadas

✅ API RESTful CRUD para tareas
✅ Autenticación con JWT
✅ Interfaz web integrada
✅ Contraseñas encriptadas con bcryptjs
✅ Middleware de validación de datos
✅ Manejo robusto de errores
✅ Logging detallado con niveles
✅ Debugging con Node.js --inspect
✅ Persistencia en archivos JSON
✅ Rutas protegidas y públicas
✅ Token almacenado en localStorage
✅ Interfaz responsiva (mobile-friendly)

## 🚀 Flujo de uso

1. **Abre Index.html** en navegador
2. **Registra un nuevo usuario** o inicia sesión
3. **Crea tareas** con título y descripción
4. **Edita tareas** haciendo clic en el botón editar
5. **Marca como completada** haciendo clic en el checkbox
6. **Filtra tareas** por estado (Todas, Activas, Completadas)
7. **Elimina tareas** haciendo clic en el botón eliminar
8. **Cierra sesión** con el botón "Cerrar Sesión"

## 🔐 Seguridad

- Contraseñas encriptadas con bcryptjs (10 rondas de hash)
- Tokens JWT válidos por 24 horas
- Validación de entrada en todas las rutas
- Protección contra XSS (escapeHTML)
- Rutas protegidas requieren autenticación
