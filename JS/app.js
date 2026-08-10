/**
 * Controlador Principal de la Aplicación
 */
const App = (() => {
  let currentView = 'panel';

  function init() {
    // Inicializar BD si no existe
    if (!StorageModule.getDatabase()) {
      BusinessModule.initSeedData();
    }

    bindEvents();
    checkAuthSession();
  }

  function checkAuthSession() {
    const session = StorageModule.getSession();
    const loginScreen = document.getElementById('login-screen');
    const appScreen = document.getElementById('app-screen');

    if (session) {
      loginScreen.classList.add('hidden');
      appScreen.classList.remove('hidden');

      document.getElementById('user-display-name').textContent = session.nombre;
      const roleBadge = document.getElementById('user-role-badge');
      roleBadge.textContent = session.rol.toUpperCase();
      roleBadge.className = `badge badge-${session.rol}`;

      // Configurar vista inicial con base en los permisos del rol[cite: 1]
      if (AuthModule.hasAccess(session.rol, 'panel')) currentView = 'panel';
      else if (AuthModule.hasAccess(session.rol, 'mesas')) currentView = 'mesas';
      else if (AuthModule.hasAccess(session.rol, 'pedidos')) currentView = 'pedidos';
      else if (AuthModule.hasAccess(session.rol, 'despachos')) currentView = 'despachos';

      navigate(currentView);
    } else {
      loginScreen.classList.remove('hidden');
      appScreen.classList.add('hidden');
    }
  }

  function bindEvents() {
    // Formulario Login
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = document.getElementById('username').value.trim();
      const pass = document.getElementById('password').value.trim();
      const errorDiv = document.getElementById('login-error');

      const res = await AuthModule.login(user, pass);
      if (res.success) {
        errorDiv.classList.add('hidden');
        checkAuthSession();
      } else {
        errorDiv.textContent = res.message;
        errorDiv.classList.remove('hidden');
      }
    });

    // Cerrar sesión
    document.getElementById('btn-logout').addEventListener('click', () => {
      AuthModule.logout();
      checkAuthSession();
    });

    // Menú Lateral Desplegable
    document.getElementById('toggle-sidebar').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Navegación de pestañas
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetView = e.currentTarget.getAttribute('data-view');
        navigate(targetView);
      });
    });

    // Cierre de Modal
    document.getElementById('modal-close').addEventListener('click', closeModal);
  }

  function navigate(viewName) {
    currentView = viewName;
    const session = StorageModule.getSession();
    
    document.querySelectorAll('.nav-btn').forEach(b => {
      if (b.getAttribute('data-view') === viewName) b.classList.add('active');
      else b.classList.remove('active');
    });

    const contentArea = document.getElementById('content-area');
    BusinessModule.renderView(viewName, contentArea, session.rol);
  }

  // Lógica de Modales
  function openModal(type) {
    const backdrop = document.getElementById('modal-container');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    const db = BusinessModule.getDB();

    backdrop.classList.remove('hidden');

    if (type === 'nuevaReserva') {
      title.textContent = 'Nueva reserva';
      let optionsMesas = db.mesas.map(m => `<option value="${m.numero}">Mesa ${m.numero} — ${m.capacidad} pers. (${m.zona})</option>`).join('');
      body.innerHTML = `
        <form onsubmit="App.guardarReserva(event)">
          <div class="form-group"><label>Cliente</label><input type="text" id="res-cliente" placeholder="Nombre completo" required></div>
          <div class="form-group"><label>Teléfono</label><input type="text" id="res-telefono" placeholder="999 999 999" required></div>
          <div class="form-group"><label>Mesa</label><select id="res-mesa">${optionsMesas}</select></div>
          <div class="form-group"><label>Fecha</label><input type="date" id="res-fecha" required></div>
          <div class="form-group"><label>Hora</label><input type="time" id="res-hora" required></div>
          <div class="form-group"><label>Personas</label><input type="number" id="res-personas" value="2" min="1" required></div>
          <div class="form-group"><label>Notas</label><textarea id="res-notas" placeholder="Alergias, celebración, etc."></textarea></div>
          <button type="submit" class="btn btn-primary btn-block">Guardar Reserva</button>
        </form>
      `;
    } else if (type === 'nuevoPedido') {
      title.textContent = 'Nuevo pedido';
      let optionsMesas = db.mesas.map(m => `<option value="${m.numero}">Mesa ${m.numero} — ${m.estado}</option>`).join('');
      let optionsPlatos = db.platos.map(p => `<option value="${p.id}">${p.nombre} — S/ ${p.precio.toFixed(2)}</option>`).join('');
      body.innerHTML = `
        <form onsubmit="App.guardarPedido(event)">
          <div class="form-group"><label>Mesa</label><select id="ped-mesa">${optionsMesas}</select></div>
          <div class="form-group"><label>Plato</label><select id="ped-plato">${optionsPlatos}</select></div>
          <div class="form-group"><label>Cantidad</label><input type="number" id="ped-cantidad" value="1" min="1" required></div>
          <button type="submit" class="btn btn-primary btn-block">Guardar Pedido</button>
        </form>
      `;
    } else if (type === 'nuevoUsuario') {
      title.textContent = 'Nuevo usuario';
      body.innerHTML = `
        <form onsubmit="App.guardarUsuario(event)">
          <div class="form-group"><label>Nombre</label><input type="text" id="usr-nombre" required></div>
          <div class="form-group"><label>Username</label><input type="text" id="usr-user" required></div>
          <div class="form-group"><label>Contraseña</label><input type="password" id="usr-pass" required></div>
          <div class="form-group"><label>Rol</label>
            <select id="usr-rol">
              <option value="admin">Administrador</option>
              <option value="mesero">Mesero</option>
              <option value="cocina">Cocina</option>
              <option value="despacho">Despacho</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Crear Usuario</button>
        </form>
      `;
    }
  }

  function closeModal() {
    document.getElementById('modal-container').classList.add('hidden');
  }

  // ACCIONES CRUD BÁSICAS
  function guardarReserva(e) {
    e.preventDefault();
    const db = BusinessModule.getDB();
    const nuevaReserva = {
      id: 'res_' + Date.now(),
      cliente: document.getElementById('res-cliente').value,
      telefono: document.getElementById('res-telefono').value,
      mesaNumero: parseInt(document.getElementById('res-mesa').value),
      fecha: document.getElementById('res-fecha').value,
      hora: document.getElementById('res-hora').value,
      personas: document.getElementById('res-personas').value,
      notas: document.getElementById('res-notas').value
    };

    db.reservas.push(nuevaReserva);
    // Cambiar estado de la mesa si aplica
    const mesa = db.mesas.find(m => m.numero === nuevaReserva.mesaNumero);
    if (mesa) mesa.estado = 'reservada';

    StorageModule.saveDatabase(db);
    closeModal();
    navigate('reservas');
  }

  function guardarPedido(e) {
    e.preventDefault();
    const db = BusinessModule.getDB();
    const mesaNum = parseInt(document.getElementById('ped-mesa').value);
    const platoId = document.getElementById('ped-plato').value;
    const cantidad = parseInt(document.getElementById('ped-cantidad').value);
    const platoObj = db.platos.find(p => p.id === platoId);

    const nuevoPedido = {
      id: 'ped_' + Date.now(),
      mesaNumero: mesaNum,
      items: [{ id: platoObj.id, nombre: platoObj.nombre, cantidad, estado: 'pendiente' }],
      total: platoObj.precio * cantidad
    };

    db.pedidos.push(nuevoPedido);
    const mesa = db.mesas.find(m => m.numero === mesaNum);
    if (mesa) mesa.estado = 'ocupada';

    StorageModule.saveDatabase(db);
    closeModal();
    navigate('pedidos');
  }

  async function guardarUsuario(e) {
    e.preventDefault();
    const db = BusinessModule.getDB();
    const pass = document.getElementById('usr-pass').value;
    const passHash = await AuthModule.hashPassword(pass);

    const nuevoUsr = {
      id: 'usr_' + Date.now(),
      nombre: document.getElementById('usr-nombre').value,
      username: document.getElementById('usr-user').value,
      passHash,
      rol: document.getElementById('usr-rol').value
    };

    db.usuarios.push(nuevoUsr);
    StorageModule.saveDatabase(db);
    closeModal();
    navigate('usuarios');
  }

  function cambiarEstadoPlato(pedidoId, itemIdx, nuevoEstado) {
    const db = BusinessModule.getDB();
    const pedido = db.pedidos.find(p => p.id === pedidoId);
    if (pedido) {
      pedido.items[itemIdx].estado = nuevoEstado;
      
      // Si todos los platos están listos, genera ticket en la cola de despachos
      if (pedido.items.every(i => i.estado === 'listo')) {
        db.despachos.push({
          id: 'desp_' + Date.now(),
          pedidoId: pedido.id,
          mesaNumero: pedido.mesaNumero,
          resumenPlatos: pedido.items.map(i => `${i.cantidad}x ${i.nombre}`).join(', '),
          estado: 'creado'
        });
      }
      StorageModule.saveDatabase(db);
      navigate('pedidos');
    }
  }

  function cambiarEstadoDespacho(despachoId, nuevoEstado) {
    const db = BusinessModule.getDB();
    const desp = db.despachos.find(d => d.id === despachoId);
    if (desp) {
      desp.estado = nuevoEstado;
      StorageModule.saveDatabase(db);
      navigate('despachos');
    }
  }

  function resetDemoData() {
    if (confirm('¿Estás seguro de resetear todos los datos a sus valores por defecto?')) {
      BusinessModule.initSeedData();
      navigate(currentView);
    }
  }

  function eliminarUsuario(id) {
    const db = BusinessModule.getDB();
    db.usuarios = db.usuarios.filter(u => u.id !== id);
    StorageModule.saveDatabase(db);
    navigate('usuarios');
  }

  return {
    init,
    openModal,
    closeModal,
    guardarReserva,
    guardarPedido,
    guardarUsuario,
    cambiarEstadoPlato,
    cambiarEstadoDespacho,
    resetDemoData,
    eliminarUsuario
  };
})();

// Inicialización de la App al cargar el documento
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});