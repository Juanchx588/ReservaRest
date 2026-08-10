/**
 * Módulo de Autenticación y Gestión de Usuarios
 */
const AuthModule = (() => {

  // Generador simple de Hash para contraseñas
  async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Carga de usuarios demo iniciales
  async function getInitialUsers() {
    return [
      { id: 'u1', nombre: 'Administrador', username: 'admin', passHash: await hashPassword('admin123'), rol: 'admin' },
      { id: 'u2', nombre: 'Mesero Principal', username: 'mesero', passHash: await hashPassword('mesero123'), rol: 'mesero' },
      { id: 'u3', nombre: 'Jefe de Cocina', username: 'cocina', passHash: await hashPassword('cocina123'), rol: 'cocina' },
      { id: 'u4', nombre: 'Encargado Despacho', username: 'despacho', passHash: await hashPassword('despacho123'), rol: 'despacho' }
    ];
  }

  // Validación de credenciales de ingreso
  async function login(username, password) {
    const db = StorageModule.getDatabase();
    if (!db || !db.usuarios) {
      return { success: false, message: 'Base de datos no inicializada.' };
    }

    const user = db.usuarios.find(u => u.username === username);
    if (!user) {
      return { success: false, message: 'Usuario o contraseña incorrectos.' };
    }

    const inputHash = await hashPassword(password);
    if (user.passHash !== inputHash) {
      return { success: false, message: 'Usuario o contraseña incorrectos.' };
    }

    // Guarda los datos de sesión activa
    StorageModule.saveSession({
      id: user.id,
      nombre: user.nombre,
      username: user.username,
      rol: user.rol
    });

    return { success: true };
  }

  // Cierre de sesión
  function logout() {
    StorageModule.clearSession();
  }

  // Verificación de permisos según el rol
  function hasAccess(rol, view) {
    const permissions = {
      admin: ['panel', 'mesas', 'reservas', 'pedidos', 'despachos', 'usuarios'],
      mesero: ['panel', 'mesas', 'reservas', 'pedidos', 'despachos'],
      cocina: ['panel', 'pedidos'],
      despacho: ['panel', 'despachos']
    };

    return permissions[rol] ? permissions[rol].includes(view) : false;
  }

  return {
    hashPassword,
    getInitialUsers,
    login,
    logout,
    hasAccess
  };
})();