# Antojos del Sol — demo de punto de venta

Demostración (nombre y logo provisionales) de un punto de venta para un **comedor o cafetería de desayunos y antojitos**.
Es una web instalable (PWA): sin servidor ni cuentas, todo se guarda en el propio dispositivo y funciona sin internet una vez abierta. Pensada para tablet (1280×800 y 800×1280).

**Abre directo, sin inicio de sesión.** El perfil se cambia desde el círculo de la esquina superior derecha (Doña Sol: acceso completo · Andrea: solo ventas y caja).

## Cómo se usa
1. **Salón**: 10 mesas con color según su estado (libre, en espera, preparando, lista, comiendo) y pedidos para llevar.
2. **Pedido**: toca la mesa → menú en fotos por categoría (Desayunos, Antojitos, Bebidas, Postres) → **Enviar a cocina** (se puede ir mandando por tandas) → **Cobrar** (efectivo con vuelto, tarjeta, depósito; domicilio y Pedidos Ya).
3. **Cocina**: tablero en columnas Pendiente → Preparando → Listo → Entregado.
4. **Caja, Menú y precios, Clientes, Reportes, Respaldo y Usuarios**: dentro de la pestaña **Más**.

- 32 platillos de ejemplo con fotos reales (Unsplash y Wikimedia Commons, ver `creditos.html`).
- Datos de ejemplo (ventas de los últimos días, caja abierta, mesas ocupadas y comandas en cocina) al abrir por primera vez.
- "Restablecer datos de ejemplo" en **Más**.

## Probar en la computadora
```bash
python -m http.server 3077
```

## Actualizar
Subir el número de versión en `sw.js` (`CACHE_NAME`) y `js/registrar-sw.js` (`VERSION_SW`); si cambian los datos de ejemplo, subir `VERSION_DATOS` en `js/demo-seed.js`.
