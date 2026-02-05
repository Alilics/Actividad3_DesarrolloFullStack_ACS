/**
 * Gestor de Tareas - Cliente integrado con API REST
 * Usa fetch() para comunicarse con http://localhost:3000
 */

const API_BASE = 'http://localhost:3000';
let token = localStorage.getItem('token');
let currentUser = localStorage.getItem('currentUser');
let tareas = [];
let filtroActual = 'todas';

// ============ AUTENTICACIÓN ============

function cambiarTab(tab) {
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    document.getElementById('form' + (tab === 'login' ? 'Login' : 'Register')).classList.add('active');
    document.getElementById('tab' + (tab === 'login' ? 'Login' : 'Register')).classList.add('active');
    
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const errorDiv = document.getElementById('loginError');

    try {
        errorDiv.textContent = 'Cargando...';
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (!res.ok) {
            errorDiv.textContent = data.error || 'Error en el login';
            return false;
        }

        // Guardar token y usuario
        token = data.token;
        currentUser = data.usuario.username;
        localStorage.setItem('token', token);
        localStorage.setItem('currentUser', currentUser);

        // Limpiar y cambiar pantalla
        document.getElementById('loginUsername').value = '';
        document.getElementById('loginPassword').value = '';
        mostrarPantalla('tareaScreen');
        document.getElementById('userDisplay').textContent = currentUser;
        cargarTareas();

        return false;
    } catch (err) {
        errorDiv.textContent = 'Error de conexión: ' + err.message;
        return false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    const passwordConfirm = document.getElementById('regPasswordConfirm').value;
    const errorDiv = document.getElementById('registerError');

    if (password !== passwordConfirm) {
        errorDiv.textContent = 'Las contraseñas no coinciden';
        return false;
    }

    try {
        errorDiv.textContent = 'Cargando...';
        const res = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (!res.ok) {
            errorDiv.textContent = data.error || 'Error en el registro';
            return false;
        }

        // Guardar token y usuario
        token = data.token;
        currentUser = data.usuario.username;
        localStorage.setItem('token', token);
        localStorage.setItem('currentUser', currentUser);

        // Limpiar y cambiar pantalla
        document.getElementById('regUsername').value = '';
        document.getElementById('regPassword').value = '';
        document.getElementById('regPasswordConfirm').value = '';
        mostrarPantalla('tareaScreen');
        document.getElementById('userDisplay').textContent = currentUser;
        cargarTareas();

        return false;
    } catch (err) {
        errorDiv.textContent = 'Error de conexión: ' + err.message;
        return false;
    }
}

function logout() {
    if (confirm('¿Cerrar sesión?')) {
        token = null;
        currentUser = null;
        localStorage.removeItem('token');
        localStorage.removeItem('currentUser');
        tareas = [];
        mostrarPantalla('authScreen');
        document.getElementById('listaTareas').innerHTML = '';
    }
}

// ============ GESTIÓN DE TAREAS ============

async function cargarTareas() {
    try {
        mostrarLoading(true);
        const res = await fetch(`${API_BASE}/tareas`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!res.ok) {
            if (res.status === 401) {
                mostrarMensaje('Sesión expirada. Inicia sesión de nuevo.', 'error');
                logout();
                return;
            }
            throw new Error(`Error ${res.status}`);
        }

        tareas = await res.json();
        renderizarTareas();
        mostrarMensaje('Tareas cargadas', 'success', 1000);
    } catch (err) {
        mostrarMensaje('Error al cargar tareas: ' + err.message, 'error');
        console.error(err);
    } finally {
        mostrarLoading(false);
    }
}

async function agregarTareaAPI() {
    const titulo = document.getElementById('inputTarea').value.trim();

    if (!titulo) {
        mostrarMensaje('Ingresa un título para la tarea', 'error');
        return;
    }

    try {
        mostrarLoading(true);
        const res = await fetch(`${API_BASE}/tareas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                titulo,
                completada: false
            })
        });

        const data = await res.json();

        if (!res.ok) {
            mostrarMensaje(data.detalles || data.error || 'Error al crear tarea', 'error');
            return;
        }

        // Agregar a lista local
        tareas.push(data.tarea);
        document.getElementById('inputTarea').value = '';
        renderizarTareas();
        mostrarMensaje('Tarea creada', 'success', 1000);
    } catch (err) {
        mostrarMensaje('Error: ' + err.message, 'error');
        console.error(err);
    } finally {
        mostrarLoading(false);
    }
}

async function actualizarTarea(id, datos) {
    try {
        mostrarLoading(true);
        const res = await fetch(`${API_BASE}/tareas/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(datos)
        });

        const data = await res.json();

        if (!res.ok) {
            mostrarMensaje(data.detalles || data.error || 'Error al actualizar', 'error');
            return;
        }

        // Actualizar en lista local
        const idx = tareas.findIndex(t => t.id === id);
        if (idx !== -1) {
            tareas[idx] = data.tarea;
        }
        renderizarTareas();
        mostrarMensaje('✅ Actualizado', 'success', 1000);
    } catch (err) {
        mostrarMensaje('Error: ' + err.message, 'error');
        console.error(err);
    } finally {
        mostrarLoading(false);
    }
}

async function eliminarTarea(id) {
    if (!confirm('¿Eliminar esta tarea?')) return;

    try {
        mostrarLoading(true);
        const res = await fetch(`${API_BASE}/tareas/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await res.json();

        if (!res.ok) {
            mostrarMensaje(data.error || 'Error al eliminar', 'error');
            return;
        }

        tareas = tareas.filter(t => t.id !== id);
        renderizarTareas();
        mostrarMensaje('Tarea eliminada', 'success', 1000);
    } catch (err) {
        mostrarMensaje('Error: ' + err.message, 'error');
        console.error(err);
    } finally {
        mostrarLoading(false);
    }
}

async function completarTarea(id) {
    const tarea = tareas.find(t => t.id === id);
    if (!tarea) return;

    await actualizarTarea(id, { completada: !tarea.completada });
}

async function editarTarea(id) {
    const tarea = tareas.find(t => t.id === id);
    if (!tarea) return;

    const nuevoTitulo = prompt('Editar título:', tarea.titulo);
    if (nuevoTitulo && nuevoTitulo.trim()) {
        await actualizarTarea(id, { titulo: nuevoTitulo });
    }
}

// ============ INTERFAZ ============

function renderizarTareas() {
    const listaTareas = document.getElementById('listaTareas');
    const tareasFiltradas = filtroActual === 'todas' 
        ? tareas 
        : filtroActual === 'completadas' 
        ? tareas.filter(t => t.completada)
        : tareas.filter(t => !t.completada);

    listaTareas.innerHTML = '';

    if (tareasFiltradas.length === 0) {
        listaTareas.innerHTML = '<li class="sin-tareas">No hay tareas</li>';
    } else {
        tareasFiltradas.forEach(tarea => {
            const li = document.createElement('li');
            li.className = `tarea ${tarea.completada ? 'completada' : ''}`;
            
            li.innerHTML = `
                <input 
                    type="checkbox" 
                    ${tarea.completada ? 'checked' : ''}
                    onchange="completarTarea(${tarea.id})"
                    class="checkbox-tarea"
                />
                <div class="tarea-contenido">
                    <span class="titulo">${escapeHTML(tarea.titulo)}</span>
                    <small class="fecha">Por: ${tarea.creadoPor || 'Anónimo'}</small>
                </div>
                <div class="tarea-botones">
                    <button class="btn-editar" onclick="editarTarea(${tarea.id})" title="Editar">Editar</button>
                    <button class="btn-eliminar" onclick="eliminarTarea(${tarea.id})" title="Eliminar">Eliminar</button>
                </div>
            `;
            
            listaTareas.appendChild(li);
        });
    }
}

function filtrarTareas(tipo) {
    filtroActual = tipo;
    
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    renderizarTareas();
}

function mostrarPantalla(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function mostrarMensaje(mensaje, tipo = 'info', duracion = 3000) {
    const div = document.getElementById('mensajeApi');
    div.textContent = mensaje;
    div.className = 'api-message ' + tipo;
    
    if (duracion) {
        setTimeout(() => {
            div.textContent = '';
            div.className = 'api-message';
        }, duracion);
    }
}

function mostrarLoading(mostrar) {
    const spinner = document.getElementById('loadingSpinner');
    if (mostrar) {
        spinner.classList.remove('hidden');
    } else {
        spinner.classList.add('hidden');
    }
}

function escapeHTML(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
}

// ============ INICIALIZACIÓN ============

document.addEventListener('DOMContentLoaded', () => {
    if (token && currentUser) {
        mostrarPantalla('tareaScreen');
        document.getElementById('userDisplay').textContent = currentUser;
        cargarTareas();
    } else {
        mostrarPantalla('authScreen');
    }
});
