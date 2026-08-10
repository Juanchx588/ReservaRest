/**
 * Módulo de Lógica de Negocio y Vistas
 */
const BusinessModule = (() => {

  // Cargar/Sembrar Datos por Defecto[cite: 1]
  async function initSeedData() {
    const defaultUsers = await AuthModule.getInitialUsers();
    
    // 8 mesas precargadas[cite: 1]
    const defaultMesas = [
      { id: 'm1', numero: 1, capacidad: 2, zona: 'Terraza', estado: 'disponible' },
      { id: 'm2', numero: 2, capacidad: 4, zona: 'Terraza', estado: 'disponible' },
      { id: 'm3', numero: 3, capacidad: 4, zona: 'Salón', estado: 'disponible' },
      { id: 'm4', numero: 4, capacidad: 6, zona: 'Salón', estado: 'disponible' },
      { id: 'm5', numero: 5, capacidad: 2, zona: 'Barra', estado: 'disponible' },
      { id: 'm6', numero: 6, capacidad: 8, zona: 'VIP', estado: 'disponible' },
      { id: 'm7', numero: 7, capacidad: 4, zona: 'Salón', estado: 'disponible' },
      { id: 'm8', numero: 8, capacidad: 4, zona: 'Terraza', estado: 'disponible' }
    ];

    // 8 platos precargados[cite: 1]
    const defaultPlatos = [
      { id: 'p1', nombre: 'Ceviche clásico', precio: 18.00 },
      { id: 'p2', nombre: 'Lomo Saltado', precio: 22.00 },
      { id: 'p3', nombre: 'Arroz con Mariscos', precio: 20.00 },
      { id: 'p4', nombre: 'Causa Lima', precio: 12.00 },
      { id: 'p5', nombre: 'Ají de Gallina', precio: 16.00 },
      { id: 'p6', nombre: 'Anticuchos', precio: 14.00 },
      { id: 'p7', nombre: 'Chicha Morada (1L)', precio: 6.00 },
      { id: 'p8', nombre: 'Pie de Limón', precio: 8.00 }
    ];

    const db = {
      usuarios: defaultUsers,
      mesas: defaultMesas,
      platos: defaultPlatos,
      reservas: [],
      pedidos: [],
      despachos: []
    };

    StorageModule.saveDatabase(db);
    return db;
  }

  function getDB() {
    let db = StorageModule.getDatabase();
    if (!db) {
      // Si la BD fue alterada o no existe, la inicializamos
      return initSeedData();
    }
    return db;
  }

  // Sanitización de strings para prevenir vulnerabilidades XSS
  function sanitize(str) {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
  }

  // RENDERIZADO DE LAS VISTAS SEGÚN SELECCIÓN
  function renderView(viewName, container, userRol) {
    const db = getDB();
    container.innerHTML = '';

    if (!AuthModule.hasAccess(userRol, viewName)) {
      container.innerHTML = `<div class="card"><h2>Acceso restringido</h2><p>No tienes permiso para ver esta sección.</p></div>`;
      return;
    }

    switch(viewName) {
      case 'panel':
        renderPanel(db, container);
        break;
      case 'mesas':
        renderMesas(db, container, userRol);
        break;
      case 'reservas':
        renderReservas(db, container, userRol);
        break;
      case 'pedidos':
        renderPedidos(db, container, userRol);
        break;
      case 'despachos':
        renderDespachos(db, container, userRol);
        break;
      case 'usuarios':
        renderUsuarios(db, container, userRol);
        break;
    }
  }

  // 1. PANEL PRINCIPAL CON ESTADÍSTICAS[cite: 1]
  function renderPanel(db, container) {
    const hoy = new Date().toISOString().split('T')[0];
    const reservasHoy = db.reservas.filter(r => r.fecha === hoy).length;
    
    // Platos pendientes en cocina
    let platosPendientes = 0;
    db.pedidos.forEach(p => {
      platosPendientes += p.items.filter(i => i.estado === 'pendiente' || i.estado === 'en preparacion').length;
    });

    const despachosActivos = db.despachos.filter(d => d.estado === 'en ruta' || d.estado === 'creado').length;
    const mesasOcupadas = db.mesas.filter(m => m.estado === 'ocupada').length;
    const mesasReservadas = db.mesas.filter(m => m.estado === 'reservada').length;

    container.innerHTML = `
      <div class="view-header">
        <h2>Resumen del día — ${new Date().toLocaleDateString('es-ES')}</h2>
      </div>
      <div class="stats-grid">
        <div class="stat-card">
          <i class="fa-solid fa-calendar-check"></i>
          <span class="stat-value">${reservasHoy}</span>
          <span class="stat-label">Reservas hoy</span>
        </div>
        <div class="stat-card">
          <i class="fa-solid fa-fire-burner"></i>
          <span class="stat-value">${platosPendientes}</span>
          <span class="stat-label">Platos pendientes</span>
        </div>
        <div class="stat-card">
          <i class="fa-solid fa-motorcycle"></i>
          <span class="stat-value">${despachosActivos}</span>
          <span class="stat-label">Despachos activos</span>
        </div>
        <div class="stat-card">
          <i class="fa-solid fa-chair"></i>
          <span class="stat-value">${mesasOcupadas}</span>
          <span class="stat-label">Mesas ocupadas</span>
        </div>
        <div class="stat-card">
          <i class="fa-solid fa-clipboard-list"></i>
          <span class="stat-value">${mesasReservadas}</span>
          <span class="stat-label">Mesas reservadas</span>
        </div>
      </div>
    `;
  }

  // 2. VISTA DE MESAS (Visual con estados de color)[cite: 1]
  function renderMesas(db, container, userRol) {
    let html = `
      <div class="view-header">
        <h2>Estado actual de las mesas</h2>
        ${userRol === 'admin' ? '<button class="btn btn-primary" onclick="App.openModal(\'nuevaMesa\')">+ Nueva mesa</button>' : ''}
      </div>
      <div class="grid-mesas">
    `;

    db.mesas.forEach(m => {
      html += `
        <div class="mesa-card ${m.estado}">
          <h3>Mesa ${m.numero}</h3>
          <p>${m.capacidad} personas · ${sanitize(m.zona)}</p>
          <div class="mesa-status">${m.estado.toUpperCase()}</div>
        </div>
      `;
    });

    html += `</div>`;

    if (userRol === 'admin') {
      html += `
        <h3>Gestión de mesas</h3>
        <div class="table-container">
          <table>
            <thead><tr><th>#</th><th>CAPACIDAD</th><th>ZONA</th><th>ESTADO</th><th>ACCIONES</th></tr></thead>
            <tbody>
      `;
      db.mesas.forEach(m => {
        html += `
          <tr>
            <td>${m.numero}</td>
            <td>${m.capacidad}</td>
            <td>${sanitize(m.zona)}</td>
            <td><span class="badge">${m.estado}</span></td>
            <td><button class="btn btn-danger" onclick="App.eliminarMesa('${m.id}')">Eliminar</button></td>
          </tr>
        `;
      });
      html += `</tbody></table></div>`;
    }

    container.innerHTML = html;
  }

  // 3. VISTA RESERVAS[cite: 1]
  function renderReservas(db, container, userRol) {
    let html = `
      <div class="view-header">
        <h2>Gestión de reservas</h2>
        ${['admin', 'mesero'].includes(userRol) ? '<button class="btn btn-primary" onclick="App.openModal(\'nuevaReserva\')">+ Nueva reserva</button>' : ''}
      </div>
      <div class="table-container">
        <table>
          <thead><tr><th>CLIENTE</th><th>TELÉFONO</th><th>MESA</th><th>FECHA</th><th>HORA</th><th>PERSONAS</th><th>NOTAS</th></tr></thead>
          <tbody>
    `;

    if (db.reservas.length === 0) {
      html += `<tr><td colspan="7" style="text-align:center;">No hay reservas registradas</td></tr>`;
    } else {
      db.reservas.forEach(r => {
        html += `
          <tr>
            <td>${sanitize(r.cliente)}</td>
            <td>${sanitize(r.telefono)}</td>
            <td>Mesa ${r.mesaNumero}</td>
            <td>${r.fecha}</td>
            <td>${r.hora}</td>
            <td>${r.personas}</td>
            <td>${sanitize(r.notas || '-')}</td>
          </tr>
        `;
      });
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;
  }

  // 4. VISTA PEDIDOS / PLATOS (Y COLA DE COCINA)[cite: 1]
  function renderPedidos(db, container, userRol) {
    let html = `<div class="view-header"><h2>Pedidos y Cola de Cocina</h2>`;
    
    if (['admin', 'mesero'].includes(userRol)) {
      html += `<button class="btn btn-primary" onclick="App.openModal(\'nuevoPedido\')">+ Nuevo pedido</button>`;
    }
    html += `</div>`;

    if (userRol === 'cocina') {
      // VISTA ESPECÍFICA COCINA[cite: 1]
      html += `<h3>Platos Pendientes y en Preparación</h3><div class="table-container"><table>
        <thead><tr><th>MESA</th><th>PLATO</th><th>CANTIDAD</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>`;
      
      let hayPendientes = false;
      db.pedidos.forEach(p => {
        p.items.forEach((item, idx) => {
          if (item.estado !== 'listo') {
            hayPendientes = true;
            html += `
              <tr>
                <td>Mesa ${p.mesaNumero}</td>
                <td>${sanitize(item.nombre)}</td>
                <td>${item.cantidad}</td>
                <td><span class="badge">${item.estado}</span></td>
                <td>
                  ${item.estado === 'pendiente' ? `<button class="btn btn-primary" onclick="App.cambiarEstadoPlato('${p.id}', ${idx}, 'en preparacion')">Preparar</button>` : ''}
                  ${item.estado === 'en preparacion' ? `<button class="btn btn-primary" style="background:var(--success)" onclick="App.cambiarEstadoPlato('${p.id}', ${idx}, 'listo')">Marcar Listo</button>` : ''}
                </td>
              </tr>
            `;
          }
        });
      });
      if(!hayPendientes) html += `<tr><td colspan="5" style="text-align:center;">No hay platos en cola de cocina</td></tr>`;
      html += `</tbody></table></div>`;
    } else {
      // VISTA GENERAL DE PEDIDOS
      html += `<div class="table-container"><table>
        <thead><tr><th>MESA</th><th>ITEMS</th><th>TOTAL</th><th>ESTADO DE PLATOS</th></tr></thead><tbody>`;
      if (db.pedidos.length === 0) {
        html += `<tr><td colspan="4" style="text-align:center;">No hay pedidos activos</td></tr>`;
      } else {
        db.pedidos.forEach(p => {
          const itemsDesc = p.items.map(i => `${i.cantidad}x ${sanitize(i.nombre)} (${i.estado})`).join('<br>');
          html += `
            <tr>
              <td>Mesa ${p.mesaNumero}</td>
              <td>${itemsDesc}</td>
              <td>S/ ${p.total.toFixed(2)}</td>
              <td>${p.items.every(i => i.estado === 'listo') ? '<span class="badge badge-despacho">Listo para Despacho</span>' : '<span class="badge badge-cocina">En Proceso</span>'}</td>
            </tr>
          `;
        });
      }
      html += `</tbody></table></div>`;
    }

    container.innerHTML = html;
  }

  // 5. VISTA DESPACHOS[cite: 1]
  function renderDespachos(db, container, userRol) {
    let html = `<div class="view-header"><h2>Gestión de Despachos</h2></div><div class="table-container"><table>
      <thead><tr><th>PEDIDO / MESA</th><th>PLATOS LISTOS</th><th>ESTADO DESPACHO</th><th>ACCIONES</th></tr></thead><tbody>`;

    if (db.despachos.length === 0) {
      html += `<tr><td colspan="4" style="text-align:center;">No hay despachos registrados</td></tr>`;
    } else {
      db.despachos.forEach(d => {
        html += `
          <tr>
            <td>Mesa ${d.mesaNumero}</td>
            <td>${sanitize(d.resumenPlatos)}</td>
            <td><span class="badge">${d.estado}</span></td>
            <td>
              ${d.estado === 'creado' && ['admin', 'mesero', 'despacho'].includes(userRol) ? `<button class="btn btn-primary" onclick="App.cambiarEstadoDespacho('${d.id}', 'en ruta')">En Ruta</button>` : ''}
              ${d.estado === 'en ruta' && ['admin', 'mesero', 'despacho'].includes(userRol) ? `<button class="btn btn-primary" style="background:var(--success)" onclick="App.cambiarEstadoDespacho('${d.id}', 'entregado')">Entregado</button>` : ''}
            </td>
          </tr>
        `;
      });
    }

    html += `</tbody></table></div>`;
    container.innerHTML = html;
  }

  // 6. VISTA USUARIOS[cite: 1]
  function renderUsuarios(db, container, userRol) {
    let html = `
      <div class="view-header">
        <h2>Usuarios</h2>
        <div>
          <button class="btn btn-primary" onclick="App.openModal('nuevoUsuario')">+ Nuevo usuario</button>
          <button class="btn btn-danger" onclick="App.resetDemoData()">Resetear datos demo</button>
        </div>
      </div>
      <div class="table-container">
        <table>
          <thead><tr><th>NOMBRE</th><th>USUARIO</th><th>ROL</th><th>ACCIONES</th></tr></thead>
          <tbody>
    `;

    db.usuarios.forEach(u => {
      html += `
        <tr>
          <td>${sanitize(u.nombre)}</td>
          <td>${sanitize(u.username)}</td>
          <td><span class="badge badge-${u.rol}">${u.rol.toUpperCase()}</span></td>
          <td>${u.username !== 'admin' ? `<button class="btn btn-danger" onclick="App.eliminarUsuario('${u.id}')">Eliminar</button>` : '-'}</td>
        </tr>
      `;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
  }

  return {
    initSeedData,
    getDB,
    renderView
  };
})();