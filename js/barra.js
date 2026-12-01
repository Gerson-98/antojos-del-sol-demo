/**
 * barra.js — Barra superior compartida de todas las pantallas.
 * Pestañas grandes estilo restaurante (Salón, Pedido, Cocina, Caja, Más),
 * reloj y el perfil activo (se cambia sin contraseña: es una demo).
 *
 * Se ejecuta al cargarse (antes que el script de cada página) y reemplaza
 * el <header id="barra" data-seccion="..."> de la página. Mantiene los ids
 * que usan los scripts de cada pantalla (nombre-usuario-activo, boton-salir,
 * nav-reportes, nav-respaldo, nav-usuarios).
 */
(() => {
  const marcador = document.getElementById('barra');
  if (!marcador) return;
  const seccion = marcador.dataset.seccion || '';

  const PESTANAS = [
    ['salon', 'inicio.html', 'Salón', '<path d="M4 10h16M6 10v9M18 10v9M3 7l9-4 9 4"/>'],
    ['pedido', 'venta.html', 'Pedido', '<path d="M8 3h8l2 3v15H6V6z"/><path d="M9 10h6M9 14h6M9 18h3"/>'],
    ['cocina', 'cocina.html', 'Cocina', '<path d="M6 13h12v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path d="M4 13h16M9 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4"/>'],
    ['caja', 'caja.html', 'Caja', '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="2.5"/><path d="M7 7V5h10v2"/>'],
  ];
  const MAS = [
    ['productos', 'productos.html', '📋 Menú y precios', ''],
    ['clientes', 'clientes.html', '👤 Clientes', ''],
    ['reportes', 'reportes.html', '📊 Reportes', 'nav-reportes'],
    ['respaldo', 'respaldo.html', '☁️ Respaldo', 'nav-respaldo'],
    ['usuarios', 'usuarios.html', '⚙️ Usuarios', 'nav-usuarios'],
  ];
  const enMas = MAS.some((m) => m[0] === seccion);

  const icono = (trazos) =>
    `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${trazos}</svg>`;

  const header = document.createElement('header');
  header.className = 'sol-barra';
  header.innerHTML = `
    <a class="sol-barra__marca" href="inicio.html" aria-label="Antojos del Sol, ir al salón">
      <img src="../icons/logo.png" alt="" />
      <span class="sol-barra__nombre">Antojos del Sol<small>Desayunos y antojitos</small></span>
    </a>
    <nav class="sol-barra__nav" aria-label="Secciones">
      ${PESTANAS.map(([id, href, texto, trazos]) => `
        <a href="${href}" class="sol-pestana${id === seccion ? ' activo' : ''}" ${id === seccion ? 'aria-current="page"' : ''}>
          ${icono(trazos)}<span>${texto}</span>
        </a>`).join('')}
      <div class="sol-menu">
        <button type="button" class="sol-pestana${enMas ? ' activo' : ''}" id="boton-mas" aria-haspopup="true" aria-expanded="false">
          ${icono('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')}<span>Más</span>
        </button>
        <div class="sol-menu__lista oculto" id="menu-mas" role="menu">
          ${MAS.map(([id, href, texto, idEnlace]) => `<a role="menuitem" href="${href}"${idEnlace ? ` id="${idEnlace}"` : ''}${id === seccion ? ' class="activo"' : ''}>${texto}</a>`).join('')}
          <a role="menuitem" href="../creditos.html">📷 Créditos de las fotos</a>
          <button type="button" role="menuitem" id="boton-restablecer-demo">↺ Restablecer datos de ejemplo</button>
        </div>
      </div>
    </nav>
    <div class="sol-barra__derecha">
      <span class="sol-barra__hora" id="barra-hora"></span>
      <div class="sol-menu">
        <button type="button" class="sol-perfil" id="boton-perfil" aria-haspopup="true" aria-expanded="false">
          <span class="sol-perfil__avatar" id="perfil-avatar">☀</span>
          <span class="sol-perfil__nombre" id="nombre-usuario-activo"></span>
        </button>
        <div class="sol-menu__lista sol-menu__lista--derecha oculto" id="menu-perfil" role="menu">
          <p class="sol-menu__titulo">Cambiar de perfil</p>
          <div id="lista-perfiles"></div>
        </div>
      </div>
      <button type="button" id="boton-salir" class="oculto" tabindex="-1" aria-hidden="true"></button>
    </div>`;
  marcador.replaceWith(header);

  // ---------- Reloj ----------
  const horaEl = header.querySelector('#barra-hora');
  const pintarHora = () => {
    horaEl.textContent = new Date().toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit' });
  };
  pintarHora();
  setInterval(pintarHora, 20000);

  // ---------- Menús desplegables ----------
  function enlazarMenu(boton, lista, alAbrir) {
    boton.addEventListener('click', (e) => {
      e.stopPropagation();
      const abrir = lista.classList.contains('oculto');
      document.querySelectorAll('.sol-menu__lista').forEach((l) => l.classList.add('oculto'));
      document.querySelectorAll('[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
      if (abrir) {
        lista.classList.remove('oculto');
        boton.setAttribute('aria-expanded', 'true');
        if (alAbrir) alAbrir();
      }
    });
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.sol-menu__lista')) return;
    document.querySelectorAll('.sol-menu__lista').forEach((l) => l.classList.add('oculto'));
    document.querySelectorAll('.sol-barra [aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });

  enlazarMenu(header.querySelector('#boton-mas'), header.querySelector('#menu-mas'));
  enlazarMenu(header.querySelector('#boton-perfil'), header.querySelector('#menu-perfil'), pintarPerfiles);

  header.querySelector('#boton-restablecer-demo').addEventListener('click', () => {
    if (!window.confirm('Se borrará lo que hayas hecho en la demo y se cargarán de nuevo los datos de ejemplo. ¿Continuar?')) return;
    window.location.href = '../index.html?restablecer=1';
  });

  // ---------- Perfil ----------
  const sesion = typeof Auth !== 'undefined' ? Auth.obtenerSesion() : null;
  if (sesion) {
    header.querySelector('#nombre-usuario-activo').textContent = sesion.nombre;
    header.querySelector('#perfil-avatar').textContent = (sesion.nombre || '☀').trim().charAt(0).toUpperCase();
  }

  async function pintarPerfiles() {
    const lista = header.querySelector('#lista-perfiles');
    let usuarios = [];
    try {
      usuarios = (await DB.obtenerTodos(DB.STORES.USUARIOS)).filter((u) => u.activo !== false && u.rol !== 'vendedor');
    } catch (err) {
      usuarios = [];
    }
    lista.innerHTML = '';
    usuarios.forEach((u) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      const activo = sesion && sesion.id === u.id;
      b.setAttribute('aria-checked', activo ? 'true' : 'false');
      b.className = activo ? 'activo' : '';
      const rol = u.rol === 'administrador' || u.rol === 'dueña' ? 'Acceso completo' : 'Solo ventas y caja';
      b.innerHTML = `<strong></strong><small>${rol}</small>`;
      b.querySelector('strong').textContent = u.nombre;
      b.addEventListener('click', async () => {
        await Auth.entrarComo(u.id);
        window.location.reload();
      });
      lista.appendChild(b);
    });
  }
})();
