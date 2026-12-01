/**
 * app.js — Arranque de la demo (index.html). No hay inicio de sesión:
 * carga los datos de ejemplo si hace falta, entra con el administrador
 * y abre el salón. El perfil se puede cambiar desde la barra superior.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const mensaje = document.getElementById('arranque-mensaje');
  try {
    if (new URLSearchParams(location.search).has('restablecer')) {
      mensaje.textContent = 'Cargando de nuevo los datos de ejemplo…';
      await DemoSeed.restablecer();
      try { localStorage.removeItem('antojos_contador_llevar'); } catch (e) { /* sin almacenamiento */ }
    } else {
      await DemoSeed.sembrarSiVacio();
    }
    let sesion = Auth.obtenerSesion();
    // La sesión guardada puede ser de datos anteriores (usuario ya no existe).
    if (sesion) {
      const usuario = await DB.obtenerPorId(DB.STORES.USUARIOS, sesion.id);
      if (!usuario || usuario.activo === false) sesion = null;
    }
    if (!sesion) await Auth.entrarComo();
    window.location.replace('pages/inicio.html');
  } catch (err) {
    console.error('No se pudo preparar la demo', err);
    mensaje.textContent = 'No se pudo abrir la demo. Recarga la página.';
  }
});
