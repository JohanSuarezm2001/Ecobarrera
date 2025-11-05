// data.js - localStorage state manager
const STATE_KEY = 'ecoState_v1';

// 📦 Cargar estado
function loadState() {
  const defaultState = {
    clients: [],
    orders: [],
    inventory: 100,
    nextOrderId: 1,
    productos: { PET: 120, HDPE: 80, PP: 50 },
    movimientos: []
  };
  const s = JSON.parse(localStorage.getItem(STATE_KEY) || JSON.stringify(defaultState));
  return { ...defaultState, ...s };
}

// 💾 Guardar estado
function saveState(s) {
  localStorage.setItem(STATE_KEY, JSON.stringify(s));
}

// 👤 Registrar cliente
function addClient(client) {
  const s = loadState();
  if (s.clients.find(c => c.id === client.id))
    return { ok: false, msg: 'ID ya registrado' };

  s.clients.push(client);
  saveState(s);
  return { ok: true };
}

// 🚛 Crear pedido (ahora guarda fecha y hora exactas)
function createOrder(clienteId, qty, estado, comentario) {
  const s = loadState();
  const client = s.clients.find(c => c.id === clienteId);
  if (!client) return { ok: false, msg: 'Cliente no existe' };

  qty = Number(qty);
  if (!qty || qty <= 0) return { ok: false, msg: 'Cantidad inválida' };

  // Resta la cantidad del pedido al inventario total
  s.inventory = Math.max(0, s.inventory - qty);

  const order = {
    id: s.nextOrderId++,
    clientId: clienteId,
    clientName: client.nombre,
    qty,
    estado,
    direccion: client.direccion || '',
    comentario,
    fecha: new Date().toLocaleString() // 🕒 Fecha exacta del pedido
  };
  s.orders.push(order);

  // 🧾 Registrar movimiento
  s.movimientos = s.movimientos || [];
  s.movimientos.push({
    fecha: new Date().toLocaleString(),
    tipo: 'Pedido',
    detalle: `Se creó pedido #${order.id} (${qty} kg para ${client.nombre})`
  });

  // 🔄 Recalcular inventario total según productos
  syncInventarioTotal(s);

  saveState(s);
  return { ok: true, order, nueva: s.inventory };
}

// 🧮 Actualizar inventario general manual
function updateInventory(delta) {
  const s = loadState();
  s.inventory = Math.max(0, s.inventory + Number(delta));
  s.movimientos = s.movimientos || [];
  s.movimientos.push({
    fecha: new Date().toLocaleString(),
    tipo: 'Inventario',
    detalle: `Ajuste manual de ${delta > 0 ? '+' + delta : delta} kg`
  });
  saveState(s);
  return s.inventory;
}

// 🔧 Actualizar producto individual y registrar movimiento
function updateProducto(nombre, delta) {
  const s = loadState();
  if (!s.productos) s.productos = {};
  if (!s.productos[nombre]) s.productos[nombre] = 0;
  s.productos[nombre] = Math.max(0, s.productos[nombre] + Number(delta));

  s.movimientos = s.movimientos || [];
  s.movimientos.push({
    fecha: new Date().toLocaleString(),
    tipo: 'Producto',
    detalle: `${delta > 0 ? '+' + delta : delta} kg en ${nombre}`
  });

  syncInventarioTotal(s);
  saveState(s);
  return s.productos[nombre];
}

// 🔄 Función para recalcular inventario total basado en los productos
function syncInventarioTotal(s) {
  if (!s) s = loadState();
  if (s.productos) {
    const total = Object.values(s.productos).reduce((a, b) => a + b, 0);
    s.inventory = Math.round(total);
  } else {
    s.inventory = s.inventory || 0;
  }
  return s.inventory;
}
