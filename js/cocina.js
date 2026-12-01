/**
 * cocina.js — Tablero de pedidos en columnas (pages/cocina.html):
 * pendiente → preparando → listo → entregado.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const sesion = Auth.requerirSesion('../index.html');
  if (!sesion) return;
  Auth.aplicarPermisosNav(sesion);

  const tablero = document.getElementById('tablero');
  const COLUMNAS = [
    { estado: 'pendiente', titulo: 'Pendiente', ayuda: 'Recién pedido', accion: 'Empezar', siguiente: 'preparando' },
    { estado: 'preparando', titulo: 'Preparando', ayuda: 'En la plancha', accion: 'Ya está listo', siguiente: 'listo' },
    { estado: 'listo', titulo: 'Listo', ayuda: 'Para servir', accion: 'Entregado', siguiente: 'entregado' },
    { estado: 'entregado', titulo: 'Entregado', ayuda: 'Últimos de hoy', accion: '', siguiente: null },
  ];
  const ANTERIOR = { preparando: 'pendiente', listo: 'preparando', entregado: 'listo' };
  const MAX_ENTREGADOS = 8;

  function escaparHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto == null ? '' : String(texto);
    return div.innerHTML;
  }

  async function pintar() {
    let comandas = [];
    try {
      comandas = await Cuentas.listarComandas();
    } catch (err) {
      console.error(err);
    }
    const inicioHoy = new Date();
    inicioHoy.setHours(0, 0, 0, 0);

    tablero.innerHTML = '';
    COLUMNAS.forEach((col) => {
      let propias = comandas.filter((c) => c.estado === col.estado);
      if (col.estado === 'entregado') {
        propias = propias
          .filter((c) => c.cambiadaEn >= inicioHoy.getTime())
          .sort((a, b) => b.cambiadaEn - a.cambiadaEn)
          .slice(0, MAX_ENTREGADOS);
      }

      const columna = document.createElement('section');
      columna.className = `columna columna--${col.estado}`;
      columna.setAttribute('aria-label', col.titulo);
      columna.innerHTML = `
        <header class="columna__cabecera">
          <span class="columna__titulo">${col.titulo}</span>
          <span class="columna__cuenta">${propias.length}</span>
          <small>${col.ayuda}</small>
        </header>
        <div class="columna__lista"></div>`;
      const lista = columna.querySelector('.columna__lista');

      if (propias.length === 0) {
        lista.innerHTML = '<p class="columna__vacia">Nada por aquí</p>';
      }

      propias.forEach((comanda) => {
        const minutos = Cuentas.minutosDesde(comanda.creadaEn);
        const tarde = col.estado !== 'entregado' && minutos >= 15;
        const tarjeta = document.createElement('article');
        tarjeta.className = 'comanda' + (tarde ? ' comanda--tarde' : '');
        tarjeta.innerHTML = `
          <div class="comanda__cabecera">
            <strong class="comanda__mesa">${escaparHtml(comanda.etiqueta)}</strong>
            <span class="comanda__tiempo">${tarde ? '⏱ ' : ''}${Cuentas.textoTiempo(comanda.creadaEn)}</span>
          </div>
          <ul class="comanda__lineas">
            ${comanda.lineas.map((l) => `
              <li><b>${l.cantidad}×</b> ${escaparHtml(l.nombre)}${l.nota ? `<em>${escaparHtml(l.nota)}</em>` : ''}</li>`).join('')}
          </ul>
          <div class="comanda__acciones"></div>`;
        const acciones = tarjeta.querySelector('.comanda__acciones');

        if (ANTERIOR[col.estado] && col.estado !== 'entregado') {
          const atras = document.createElement('button');
          atras.type = 'button';
          atras.className = 'comanda__atras';
          atras.setAttribute('aria-label', `Regresar a ${ANTERIOR[col.estado]}`);
          atras.textContent = '↶';
          atras.addEventListener('click', () => mover(comanda.id, ANTERIOR[col.estado]));
          acciones.appendChild(atras);
        }
        if (col.siguiente) {
          const avanzar = document.createElement('button');
          avanzar.type = 'button';
          avanzar.className = `comanda__avanzar comanda__avanzar--${col.siguiente}`;
          avanzar.textContent = col.accion;
          avanzar.addEventListener('click', () => mover(comanda.id, col.siguiente));
          acciones.appendChild(avanzar);
        } else {
          acciones.innerHTML = `<span class="comanda__hecho">✓ ${new Date(comanda.cambiadaEn).toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit' })}</span>`;
        }
        lista.appendChild(tarjeta);
      });

      tablero.appendChild(columna);
    });

    document.getElementById('cocina-actualizado').textContent =
      `Actualizado ${new Date().toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit' })}`;
  }

  async function mover(id, estado) {
    await Cuentas.cambiarEstado(id, estado);
    await pintar();
  }

  await pintar();
  setInterval(pintar, 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pintar();
  });
});
