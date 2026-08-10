/**
 * Módulo de almacenamiento local y protección de integridad
 */
const StorageModule = (() => {
  const DB_KEY = 'restaurante_db';
  const SESSION_KEY = 'restaurante_session';

  // Firma hash simple de integridad para evitar manipulación externa
  function generateChecksum(dataString) {
    let hash = 0;
    for (let i = 0; i < dataString.length; i++) {
      const char = dataString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return hash.toString();
  }

  // Guardar datos con suma de verificación
  function saveDatabase(data) {
    const rawData = JSON.stringify(data);
    const checksum = generateChecksum(rawData);
    const payload = { data: rawData, checksum };
    localStorage.setItem(DB_KEY, JSON.stringify(payload));
  }

  // Leer base de datos con verificación de manipulaciones
  function getDatabase() {
    const item = localStorage.getItem(DB_KEY);
    if (!item) return null;

    try {
      const payload = JSON.parse(item);
      // Validar si el checksum coincide
      if (generateChecksum(payload.data) !== payload.checksum) {
        console.warn('¡Alerta de Seguridad! Datos manipulados externamente. Reajustando...');
        return null;
      }
      return JSON.parse(payload.data);
    } catch (e) {
      console.error('Error al recuperar Storage', e);
      return null;
    }
  }

  // Sesión actual
  function getSession() {
    const session = localStorage.getItem(SESSION_KEY);
    return session ? JSON.parse(session) : null;
  }

  function saveSession(sessionData) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  return {
    saveDatabase,
    getDatabase,
    getSession,
    saveSession,
    clearSession
  };
})();