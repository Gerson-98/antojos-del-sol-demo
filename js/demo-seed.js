/**
 * demo-seed.js — Datos de ejemplo de la demo "Antojos del Sol".
 * Carga productos con fotos, usuarios de prueba y algunas ventas de los
 * últimos días para que reportes y caja no se vean vacíos. Todo es inventado.
 * Se ejecuta solo la primera vez (si la base está vacía) o al restablecer.
 */
const DemoSeed = (() => {
  const CATALOGO = [
    // [nombre, precio, categoría, foto]
    ['Desayuno chapín', 38, 'Desayunos', 'desayuno-chapin'],
    ['Desayuno típico con aguacate', 42, 'Desayunos', 'desayuno-tipico'],
    ['Huevos estrellados', 28, 'Desayunos', 'huevos-estrellados'],
    ['Huevos revueltos con pan', 26, 'Desayunos', 'huevos-revueltos'],
    ['Huevos rancheros', 35, 'Desayunos', 'huevos-rancheros'],
    ['Omelette de jamón', 32, 'Desayunos', 'omelette'],
    ['Panqueques con miel (3)', 28, 'Desayunos', 'panqueques'],
    ['Pan francés con fruta', 32, 'Desayunos', 'pan-frances'],
    ['Waffles con banano', 30, 'Desayunos', 'waffles'],
    ['Fruta con yogur y granola', 25, 'Desayunos', 'yogur-granola'],
    ['Plátanos fritos', 18, 'Desayunos', 'platanos-fritos'],
    ['Tamal colorado', 15, 'Antojitos', 'tamal-colorado'],
    ['Chuchitos (3)', 18, 'Antojitos', 'chuchitos'],
    ['Shuco', 20, 'Antojitos', 'shuco'],
    ['Pupusas (2)', 20, 'Antojitos', 'pupusas'],
    ['Empanadas (3)', 22, 'Antojitos', 'empanadas'],
    ['Tacos dorados (3)', 22, 'Antojitos', 'tacos-dorados'],
    ['Elote en vaso', 15, 'Antojitos', 'elote-vaso'],
    ['Café americano', 10, 'Bebidas', 'cafe-americano'],
    ['Capuchino', 18, 'Bebidas', 'capuchino'],
    ['Chocolate caliente', 15, 'Bebidas', 'chocolate'],
    ['Licuado de banano', 18, 'Bebidas', 'licuado-banano'],
    ['Licuado de fresa', 20, 'Bebidas', 'licuado-fresa'],
    ['Jugo de naranja', 15, 'Bebidas', 'jugo-naranja'],
    ['Rosa de jamaica', 10, 'Bebidas', 'rosa-jamaica'],
    ['Limonada con hierbabuena', 12, 'Bebidas', 'limonada'],
    ['Chocobanano con manía', 10, 'Postres', 'chocobanano'],
    ['Churros con chocolate', 20, 'Postres', 'churros'],
    ['Flan de la casa', 15, 'Postres', 'flan'],
    ['Pastel de fresas', 22, 'Postres', 'pastel-fresas'],
    ['Banana split', 30, 'Postres', 'banana-split'],
    ['Cono de helado', 8, 'Postres', 'cono-helado'],
  ];

  // Si cambian los datos de ejemplo (fotos, productos), subir este número:
  // los dispositivos con datos de una versión anterior se renuevan al abrir.
  const VERSION_DATOS = '3';
  const CLAVE_VERSION = 'antojos_datos_version';

  const aleatorio = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  async function cargarFoto(nombre) {
    try {
      const r = await fetch(new URL(`assets/productos/${nombre}.webp`, document.baseURI).href);
      return r.ok ? await r.blob() : null;
    } catch (err) {
      return null; // sin internet y sin caché: el producto queda sin foto
    }
  }

  async function construirDatos() {
    const ahora = Date.now();
    const usuarios = [
      { id: 1, nombre: 'Doña Sol (dueña)', usuario: 'demo', rol: 'administrador', clave: 'demo' },
      { id: 2, nombre: 'Andrea (mesera)', usuario: 'caja', rol: 'cajero', clave: 'caja' },
    ];
    for (const u of usuarios) {
      const { salt, hash } = await crearHashConSalt(u.clave);
      u.passwordSalt = salt;
      u.passwordHash = hash;
      u.activo = true;
      u.creadoEn = ahora;
      delete u.clave;
    }

    const fotos = await Promise.all(CATALOGO.map((c) => cargarFoto(c[3])));
    const productos = CATALOGO.map(([nombre, precio, categoria], i) => {
      const p = { id: i + 1, nombre, precio, categoria, activo: true, creadoEn: ahora };
      if (fotos[i]) p.imagenBlob = fotos[i];
      return p;
    });
    const porNombre = (n) => productos.find((p) => p.nombre === n);

    // Ventas de los últimos 6 días (cajas cerradas) + el turno de hoy (abierto).
    const cajas = [];
    const ventas = [];
    const detalle = [];
    let numeroRecibo = 0;
    const HORA = 3600 * 1000;

    function generarVentas(cajaId, desde, hasta, cantidad) {
      let totalEfectivo = 0;
      const tiempos = Array.from({ length: cantidad }, () => aleatorio(desde, hasta)).sort((a, b) => a - b);
      for (const fecha of tiempos) {
        numeroRecibo += 1;
        const ventaId = numeroRecibo;
        const lineas = [];
        const nLineas = aleatorio(1, 3);
        const usados = new Set();
        for (let k = 0; k < nLineas; k++) {
          const prod = productos[aleatorio(0, productos.length - 1)];
          if (usados.has(prod.id)) continue;
          usados.add(prod.id);
          const cantidadLinea = Math.random() < 0.25 ? 2 : 1;
          lineas.push({ prod, cantidad: cantidadLinea });
        }
        const total = lineas.reduce((s, l) => s + l.prod.precio * l.cantidad, 0);
        const r = Math.random();
        const metodoPago = r < 0.68 ? 'efectivo' : r < 0.9 ? 'tarjeta' : 'deposito';
        if (metodoPago === 'efectivo') totalEfectivo += total;
        const venta = {
          id: ventaId, numeroRecibo, fecha, usuarioId: Math.random() < 0.6 ? 2 : 1, metodoPago, total, cajaId,
          esDomicilio: false, esPedidosYa: false, tipoEntrega: 'local', costoEnvio: 0,
          etiquetaPedido: Math.random() < 0.65 ? `Mesa ${aleatorio(1, 10)}` : 'Para llevar',
          clienteId: null, clienteNombre: '', clienteTelefono: '', clienteDireccion: '', telefonoAlterno: '', notasEntrega: '',
        };
        if (metodoPago === 'tarjeta') Object.assign(venta, { bancoId: 1, bancoNombre: 'Banco Demo', numeroTransaccion: String(aleatorio(100000, 999999)) });
        if (metodoPago === 'deposito') Object.assign(venta, { bancoId: 1, bancoNombre: 'Banco Demo', numeroCuenta: String(aleatorio(1000000, 9999999)) });
        ventas.push(venta);
        for (const l of lineas) {
          detalle.push({
            id: detalle.length + 1, ventaId, productoId: l.prod.id, nombreProducto: l.prod.nombre,
            precioUnitario: l.prod.precio, cantidad: l.cantidad, extra: 0, nota: '',
            subtotal: l.prod.precio * l.cantidad,
          });
        }
      }
      return totalEfectivo;
    }

    const hoy = new Date();
    for (let d = 6; d >= 1; d--) {
      const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - d, 8, 0, 0).getTime();
      const cajaId = cajas.length + 1;
      const efectivo = generarVentas(cajaId, base + 10 * 60000, base + 7 * HORA, aleatorio(9, 16));
      cajas.push({
        id: cajaId, usuarioId: 2, fechaApertura: base, montoInicial: 100, fechaCierre: base + 8 * HORA,
        montoContado: 100 + efectivo, diferencia: 0, motivoDiferencia: '', usuarioCierreId: 2, cerrada: true,
      });
    }
    // Turno de hoy: abierto, con ventas ya hechas.
    const cajaHoy = cajas.length + 1;
    const apertura = ahora - 5 * HORA;
    generarVentas(cajaHoy, apertura + 10 * 60000, ahora - 5 * 60000, aleatorio(7, 11));
    cajas.push({
      id: cajaHoy, usuarioId: 2, fechaApertura: apertura, montoInicial: 100, fechaCierre: null,
      montoContado: null, diferencia: null, cerrada: false,
    });

    // Salón de hoy: mesas ocupadas y comandas en distintos estados para que
    // el tablero de cocina y el salón se vean con movimiento.
    const MIN = 60000;
    const linea = (n, cantidad, enviado = cantidad, nota = '') => {
      const p = porNombre(n);
      return { productoId: p.id, nombre: p.nombre, precio: p.precio, cantidad, extra: 0, nota, enviado };
    };
    const abiertas = [
      { clave: 'mesa-2', tipo: 'mesa', numero: 2, etiqueta: 'Mesa 2', hace: 34, estado: 'entregado',
        lineas: [linea('Desayuno chapín', 2), linea('Café americano', 2), linea('Jugo de naranja', 1)] },
      { clave: 'mesa-4', tipo: 'mesa', numero: 4, etiqueta: 'Mesa 4', hace: 12, estado: 'preparando',
        lineas: [linea('Huevos rancheros', 1), linea('Panqueques con miel (3)', 1, 1, 'Sin mantequilla'), linea('Licuado de banano', 2)] },
      { clave: 'mesa-5', tipo: 'mesa', numero: 5, etiqueta: 'Mesa 5', hace: 4, estado: 'pendiente',
        lineas: [linea('Tamal colorado', 3), linea('Chocolate caliente', 3)] },
      { clave: 'mesa-8', tipo: 'mesa', numero: 8, etiqueta: 'Mesa 8', hace: 21, estado: 'listo',
        lineas: [linea('Pupusas (2)', 2), linea('Rosa de jamaica', 2), linea('Churros con chocolate', 1)] },
      { clave: 'llevar-1', tipo: 'llevar', numero: 1, etiqueta: 'Para llevar #1 · Carlos', hace: 7, estado: 'preparando',
        lineas: [linea('Shuco', 2), linea('Limonada con hierbabuena', 2)] },
    ];
    const cuentas = [];
    const comandas = [];
    abiertas.forEach((c, i) => {
      const abiertaEn = ahora - c.hace * MIN;
      c.lineas.forEach((l, k) => { l.lineaId = k + 1; });
      cuentas.push({ clave: c.clave, tipo: c.tipo, numero: c.numero, etiqueta: c.etiqueta, lineas: c.lineas, abiertaEn, actualizadaEn: abiertaEn });
      comandas.push({
        id: i + 1, cuentaClave: c.clave, etiqueta: c.etiqueta, estado: c.estado, creadaEn: abiertaEn,
        cambiadaEn: abiertaEn + Math.min(c.hace - 1, 6) * MIN,
        lineas: c.lineas.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, nota: l.nota })),
      });
    });
    // Pedidos ya cobrados y entregados más temprano.
    [['Mesa 1', 58, [['Huevos estrellados', 2], ['Capuchino', 2]]],
     ['Para llevar', 46, [['Chuchitos (3)', 2], ['Café americano', 1]]],
     ['Mesa 6', 40, [['Waffles con banano', 1], ['Licuado de fresa', 1]]]].forEach(([etiqueta, hace, ls]) => {
      comandas.push({
        id: comandas.length + 1, cuentaClave: '', etiqueta, estado: 'entregado',
        creadaEn: ahora - hace * MIN, cambiadaEn: ahora - (hace - 15) * MIN,
        lineas: ls.map(([n, cantidad]) => ({ nombre: n, cantidad, nota: '' })),
      });
    });

    return {
      cuentas,
      comandas,
      usuarios,
      productos,
      clientes: [],
      bancos: [{ id: 1, nombre: 'Banco Demo' }],
      ajustes: [{ id: 1, telefonoNegocio: '5555-0000', direccionNegocio: '4a. avenida 3-21, zona 1 (demo)' }],
      cajas,
      ventas,
      detalle_venta: detalle,
      gastos: [],
    };
  }

  function marcarVersion() {
    try { localStorage.setItem(CLAVE_VERSION, VERSION_DATOS); } catch (err) { /* sin almacenamiento */ }
  }

  // Carga los datos de ejemplo si no hay usuarios o son de una versión anterior.
  async function sembrarSiVacio() {
    let version = null;
    try { version = localStorage.getItem(CLAVE_VERSION); } catch (err) { version = null; }
    if ((await Auth.existeAlgunUsuario()) && version === VERSION_DATOS) return false;
    await DB.reemplazarTodo(await construirDatos());
    marcarVersion();
    return true;
  }

  // Borra todo lo que se haya hecho y vuelve a cargar los datos de ejemplo.
  async function restablecer() {
    await DB.reemplazarTodo(await construirDatos());
    marcarVersion();
    Auth.logout();
  }

  return { sembrarSiVacio, restablecer };
})();
