/**
 * inicio.js — Salón (pages/inicio.html): mesas, pedidos para llevar y el
 * resumen del día. Se refresca solo cada 20 segundos.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const sesion = Auth.requerirSesion('../index.html');
  if (!sesion) return;
  Auth.aplicarPermisosNav(sesion);

  if (typeof VERSION_SW !== 'undefined') {
    document.getElementById('inicio-version').textContent = `Versión ${VERSION_SW}`;
  }

  const esAdmin = Auth.esAdministrador(sesion);
  if (!esAdmin) {
    // El perfil de mesera no ve el monto vendido.
    const ventasHoyWrap = document.getElementById('resumen-ventas-hoy-wrap');
    if (ventasHoyWrap) ventasHoyWrap.remove();
  }

  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  const nombreCorto = (sesion.nombre || '').replace(/\s*\(.*\)\s*$/, '');
  document.getElementById('salon-saludo').textContent = nombreCorto ? `${saludo}, ${nombreCorto}` : saludo;
  const fechaTexto = new Date().toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('resumen-fecha-hoy').textContent = fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1);

  await pintar(esAdmin);
  setInterval(() => pintar(esAdmin), 20000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pintar(esAdmin);
  });
});

const ETIQUETA_ESTADO_MESA = {
  pendiente: 'En espera de cocina',
  preparando: 'Preparando',
  listo: '¡Listo para servir!',
  entregado: 'Comiendo',
};

function escaparHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto == null ? '' : String(texto);
  return div.innerHTML;
}

async function pintar(esAdmin) {
  let cuentas = [];
  let comandas = [];
  try {
    [cuentas, comandas] = await Promise.all([Cuentas.listar(), Cuentas.listarComandas()]);
  } catch (err) {
    console.error(err);
  }
  const activas = comandas.filter((c) => c.estado !== 'entregado');

  // ---------- Mesas ----------
  const grid = document.getElementById('mesas-grid');
  grid.innerHTML = '';
  let ocupadas = 0;
  for (let n = 1; n <= Cuentas.NUM_MESAS; n++) {
    const cuenta = cuentas.find((c) => c.clave === `mesa-${n}`);
    const tarjeta = document.createElement('a');
    tarjeta.href = `venta.html?cuenta=mesa-${n}`;
    if (!cuenta || cuenta.lineas.length === 0) {
      tarjeta.className = 'mesa mesa--libre';
      tarjeta.innerHTML = `
        <span class="mesa__numero">${n}</span>
        <span class="mesa__estado">Libre</span>
        <span class="mesa__accion">Abrir mesa</span>`;
    } else {
      ocupadas += 1;
      const estado = Cuentas.estadoCocina(cuenta.clave, comandas) || 'pendiente';
      const sinEnviar = Cuentas.pendientesDeEnviar(cuenta.lineas);
      tarjeta.className = `mesa mesa--${estado}`;
      tarjeta.innerHTML = `
        <span class="mesa__numero">${n}</span>
        <span class="mesa__estado">${sinEnviar > 0 ? 'Pedido sin enviar' : ETIQUETA_ESTADO_MESA[estado]}</span>
        <span class="mesa__total">${Cuentas.formatearMoneda(Cuentas.totalLineas(cuenta.lineas))}</span>
        <span class="mesa__meta">${Cuentas.piezas(cuenta.lineas)} platillos · ${Cuentas.textoTiempo(cuenta.abiertaEn)}</span>`;
      tarjeta.setAttribute('aria-label', `Mesa ${n}, ${ETIQUETA_ESTADO_MESA[estado]}`);
    }
    grid.appendChild(tarjeta);
  }
  document.getElementById('resumen-mesas').textContent = `${ocupadas}/${Cuentas.NUM_MESAS}`;
  document.getElementById('resumen-cocina').textContent = String(activas.length);

  // ---------- Para llevar ----------
  const lista = document.getElementById('lista-llevar');
  const llevar = cuentas.filter((c) => c.tipo === 'llevar' && c.lineas.length > 0).sort((a, b) => a.abiertaEn - b.abiertaEn);
  lista.innerHTML = llevar.length === 0
    ? '<p class="lista-llevar__vacio">No hay pedidos para llevar abiertos.</p>'
    : '';
  llevar.forEach((c) => {
    const estado = Cuentas.estadoCocina(c.clave, comandas) || 'pendiente';
    const a = document.createElement('a');
    a.href = `venta.html?cuenta=${encodeURIComponent(c.clave)}`;
    a.className = `pedido-llevar pedido-llevar--${estado}`;
    a.innerHTML = `
      <span class="pedido-llevar__titulo">${escaparHtml(c.etiqueta)}</span>
      <span class="insignia insignia--${estado}">${Cuentas.ETIQUETAS_ESTADO[estado]}</span>
      <span class="pedido-llevar__meta">${Cuentas.piezas(c.lineas)} platillos · ${Cuentas.textoTiempo(c.abiertaEn)}</span>
      <span class="pedido-llevar__total">${Cuentas.formatearMoneda(Cuentas.totalLineas(c.lineas))}</span>`;
    lista.appendChild(a);
  });

  // ---------- Caja y ventas de hoy ----------
  try {
    const cajas = await DB.obtenerTodos(DB.STORES.CAJAS);
    const hayAbierta = cajas.some((c) => !c.cerrada);
    const estadoCajaEl = document.getElementById('resumen-estado-caja');
    estadoCajaEl.textContent = hayAbierta ? 'Abierta' : 'Cerrada';
    estadoCajaEl.classList.toggle('dato-sol__valor--alerta', !hayAbierta);

    if (!esAdmin) return;
    const inicioHoy = new Date();
    inicioHoy.setHours(0, 0, 0, 0);
    const ventas = await DB.obtenerTodos(DB.STORES.VENTAS);
    const totalHoy = ventas
      .filter((v) => !v.cancelada && v.fecha >= inicioHoy.getTime())
      .reduce((s, v) => s + (v.total || 0), 0);
    document.getElementById('resumen-ventas-hoy').textContent = Cuentas.formatearMoneda(totalHoy);
  } catch (err) {
    console.error(err);
  }
}
