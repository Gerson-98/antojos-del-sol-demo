/**
 * cuentas.js — Mesas, pedidos para llevar y comandas de cocina.
 *
 * Una "cuenta" es lo que una mesa (o un pedido para llevar) ha pedido y
 * todavía no ha pagado. Cada vez que se manda algo a cocina se crea una
 * "comanda" con solo lo nuevo, que avanza en el tablero:
 * pendiente → preparando → listo → entregado.
 */
const Cuentas = (() => {
  const NUM_MESAS = 10;
  const ESTADOS = ['pendiente', 'preparando', 'listo', 'entregado'];
  const ETIQUETAS_ESTADO = {
    pendiente: 'Pendiente',
    preparando: 'Preparando',
    listo: 'Listo',
    entregado: 'Entregado',
  };
  const CLAVE_CONTADOR_LLEVAR = 'antojos_contador_llevar';

  function formatearMoneda(monto) {
    return 'Q ' + (monto || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function minutosDesde(ts) {
    return Math.max(0, Math.floor((Date.now() - ts) / 60000));
  }

  function textoTiempo(ts) {
    const m = minutosDesde(ts);
    if (m < 1) return 'ahora';
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    return `${h} h ${m % 60} min`;
  }

  function totalLineas(lineas) {
    return (lineas || []).reduce((s, l) => s + (l.precio + (l.extra || 0)) * l.cantidad, 0);
  }

  function piezas(lineas) {
    return (lineas || []).reduce((s, l) => s + l.cantidad, 0);
  }

  function pendientesDeEnviar(lineas) {
    return (lineas || []).reduce((s, l) => s + Math.max(0, l.cantidad - (l.enviado || 0)), 0);
  }

  async function listar() {
    return DB.obtenerTodos(DB.STORES.CUENTAS);
  }

  async function obtener(clave) {
    return (await DB.obtenerPorId(DB.STORES.CUENTAS, clave)) || null;
  }

  async function guardar(cuenta) {
    cuenta.actualizadaEn = Date.now();
    await DB.actualizar(DB.STORES.CUENTAS, cuenta);
    return cuenta;
  }

  async function eliminar(clave) {
    await DB.eliminar(DB.STORES.CUENTAS, clave);
  }

  function nuevaMesa(numero) {
    return {
      clave: `mesa-${numero}`,
      tipo: 'mesa',
      numero,
      etiqueta: `Mesa ${numero}`,
      lineas: [],
      abiertaEn: Date.now(),
      actualizadaEn: Date.now(),
    };
  }

  // Número correlativo para los pedidos para llevar (no se repite con los
  // que ya están abiertos).
  async function nuevaParaLlevar() {
    const abiertas = (await listar()).filter((c) => c.tipo === 'llevar');
    let contador = 0;
    try { contador = parseInt(localStorage.getItem(CLAVE_CONTADOR_LLEVAR), 10) || 0; } catch (e) { contador = 0; }
    const mayor = abiertas.reduce((m, c) => Math.max(m, c.numero || 0), 0);
    const numero = Math.max(contador, mayor) + 1;
    try { localStorage.setItem(CLAVE_CONTADOR_LLEVAR, String(numero)); } catch (e) { /* sin almacenamiento */ }
    return {
      clave: `llevar-${numero}`,
      tipo: 'llevar',
      numero,
      nombreCliente: '',
      etiqueta: `Para llevar #${numero}`,
      lineas: [],
      abiertaEn: Date.now(),
      actualizadaEn: Date.now(),
    };
  }

  function etiquetaDe(cuenta) {
    if (cuenta.tipo === 'mesa') return `Mesa ${cuenta.numero}`;
    const base = `Para llevar #${cuenta.numero}`;
    return cuenta.nombreCliente ? `${base} · ${cuenta.nombreCliente}` : base;
  }

  // Manda a cocina solo lo que todavía no se ha enviado. Devuelve la comanda
  // creada o null si no había nada nuevo. Guarda la cuenta actualizada.
  async function enviarACocina(cuenta, { guardarCuenta = true } = {}) {
    const lineas = [];
    cuenta.lineas.forEach((l) => {
      const nuevas = l.cantidad - (l.enviado || 0);
      if (nuevas > 0) lineas.push({ nombre: l.nombre, cantidad: nuevas, nota: l.nota || '' });
      l.enviado = l.cantidad;
    });
    if (lineas.length === 0) return null;
    const ahora = Date.now();
    const comanda = {
      cuentaClave: cuenta.clave,
      etiqueta: cuenta.etiqueta,
      lineas,
      estado: 'pendiente',
      creadaEn: ahora,
      cambiadaEn: ahora,
    };
    comanda.id = await DB.agregar(DB.STORES.COMANDAS, comanda);
    if (guardarCuenta) await guardar(cuenta);
    return comanda;
  }

  async function listarComandas() {
    const todas = await DB.obtenerTodos(DB.STORES.COMANDAS);
    return todas.sort((a, b) => a.creadaEn - b.creadaEn);
  }

  async function cambiarEstado(id, estado) {
    const comanda = await DB.obtenerPorId(DB.STORES.COMANDAS, id);
    if (!comanda) return null;
    comanda.estado = estado;
    comanda.cambiadaEn = Date.now();
    await DB.actualizar(DB.STORES.COMANDAS, comanda);
    return comanda;
  }

  // Estado de cocina de una cuenta: el más atrasado de sus comandas activas
  // (si algo sigue pendiente, la mesa está "pendiente").
  function estadoCocina(clave, comandas) {
    const propias = comandas.filter((c) => c.cuentaClave === clave);
    if (propias.length === 0) return null;
    for (const estado of ESTADOS) {
      if (propias.some((c) => c.estado === estado)) return estado;
    }
    return null;
  }

  return {
    NUM_MESAS,
    ESTADOS,
    ETIQUETAS_ESTADO,
    formatearMoneda,
    minutosDesde,
    textoTiempo,
    totalLineas,
    piezas,
    pendientesDeEnviar,
    listar,
    obtener,
    guardar,
    eliminar,
    nuevaMesa,
    nuevaParaLlevar,
    etiquetaDe,
    enviarACocina,
    listarComandas,
    cambiarEstado,
    estadoCocina,
  };
})();

window.Cuentas = Cuentas;
