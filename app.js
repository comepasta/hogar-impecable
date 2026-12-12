const STORAGE_KEY = "sistema_limpieza_hogar_impecable_v1";

const AROMAS_DESINFECTANTE = ["Pino", "Manzana", "Canela", "Cherry", "Lavanda"];

const CATALOGO_PRODUCTOS = [
  { id: "desinfectante", nombre: "Desinfectante", tieneAroma: true, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "cloro", nombre: "Cloro", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "cera", nombre: "Cera", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "suavizante", nombre: "Suavizante", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "jabon_liquido", nombre: "Jabón líquido (Brisol / Lavaplatos)", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "desengrasante", nombre: "Desengrasante", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "jabon_lavar", nombre: "Jabón de lavar", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 },
  { id: "ciclon", nombre: "Ciclón (Limpia poceta)", tieneAroma: false, compraDefecto: 1.0, ventaDefecto: 1.5 }
];

const CATALOGO_COMBOS = [
  {
    id: "combo_6",
    nombre: "Combo de Limpieza",
    ventaDefecto: 6.0,
    descripcion: "1 L Cloro + 1 L Desinfectante + 1 L Jabón líquido (Brisol / Lavaplatos)",
    incluyeDesinfectante: true,
    litrosPorProducto: {
      cloro: 1,
      desinfectante: 1,
      jabon_liquido: 1
    }
  },
  {
    id: "super_combo_10",
    nombre: "Súper Combo de Limpieza",
    ventaDefecto: 10.0,
    descripcion: "1 L Suavizante + 1 L Cloro + 1 L Desinfectante + 1 L Jabón líquido (Brisol) + 1 L Cera",
    incluyeDesinfectante: true,
    litrosPorProducto: {
      suavizante: 1,
      cloro: 1,
      desinfectante: 1,
      jabon_liquido: 1,
      cera: 1
    }
  }
];

function crearPreciosProductosPorDefecto() {
  const mapa = {};
  CATALOGO_PRODUCTOS.forEach((prod) => {
    mapa[prod.id] = {
      compra: prod.compraDefecto,
      venta: prod.ventaDefecto
    };
  });
  return mapa;
}

function crearPreciosCombosPorDefecto() {
  const mapa = {};
  CATALOGO_COMBOS.forEach((combo) => {
    mapa[combo.id] = {
      venta: combo.ventaDefecto
    };
  });
  return mapa;
}

let filtroActualEntregas = "todos";
let estadoApp = cargarEstado();

function normalizarPedido(p) {
  const estado = p.estado === "entregado" ? "entregado" : "pendiente";
  const estadoCobro = p.estadoCobro === "cobrado" ? "cobrado" : "deuda";
  const timestamp = Number.isFinite(Number(p.timestamp)) ? Number(p.timestamp) : Date.now();
  return {
    ...p,
    estado,
    estadoCobro,
    timestamp
  };
}

function cargarEstado() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const preciosProdDef = crearPreciosProductosPorDefecto();
    const preciosCombDef = crearPreciosCombosPorDefecto();

    if (!raw) {
      return {
        pedidos: [],
        preciosProductos: preciosProdDef,
        preciosCombos: preciosCombDef
      };
    }

    const parsed = JSON.parse(raw);
    const preciosProdCargados = { ...preciosProdDef };
    if (parsed.preciosProductos && typeof parsed.preciosProductos === "object") {
      CATALOGO_PRODUCTOS.forEach((p) => {
        const item = parsed.preciosProductos[p.id];
        if (item) {
          preciosProdCargados[p.id] = {
            compra: Number.isFinite(Number(item.compra)) ? Number(item.compra) : p.compraDefecto,
            venta: Number.isFinite(Number(item.venta)) ? Number(item.venta) : p.ventaDefecto
          };
        }
      });
    }

    const preciosCombCargados = { ...preciosCombDef };
    if (parsed.preciosCombos && typeof parsed.preciosCombos === "object") {
      CATALOGO_COMBOS.forEach((c) => {
        const item = parsed.preciosCombos[c.id];
        if (item && Number.isFinite(Number(item.venta))) {
          preciosCombCargados[c.id] = { venta: Number(item.venta) };
        }
      });
    }

    const pedidosNormalizados = Array.isArray(parsed.pedidos)
      ? parsed.pedidos.map(normalizarPedido)
      : [];

    return {
      pedidos: pedidosNormalizados,
      preciosProductos: preciosProdCargados,
      preciosCombos: preciosCombCargados
    };
  } catch (err) {
    console.error("Error cargando datos guardados:", err);
    return {
      pedidos: [],
      preciosProductos: crearPreciosProductosPorDefecto(),
      preciosCombos: crearPreciosCombosPorDefecto()
    };
  }
}

function guardarEstado() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estadoApp));
}

function exportarRespaldoJSON() {
  const blob = new Blob([JSON.stringify(estadoApp, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const fecha = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `respaldo-hogar-impecable-${fecha}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function obtenerPreciosProducto(idProducto) {
  const def = CATALOGO_PRODUCTOS.find((p) => p.id === idProducto);
  const actual = estadoApp.preciosProductos && estadoApp.preciosProductos[idProducto];
  return {
    compra: actual ? Number(actual.compra) : (def ? def.compraDefecto : 0),
    venta: actual ? Number(actual.venta) : (def ? def.ventaDefecto : 0)
  };
}

function obtenerPrecioVentaCombo(idCombo) {
  const def = CATALOGO_COMBOS.find((c) => c.id === idCombo);
  const actual = estadoApp.preciosCombos && estadoApp.preciosCombos[idCombo];
  return actual ? Number(actual.venta) : (def ? def.ventaDefecto : 0);
}

function formatoUSD(valor) {
  return `$${(Number(valor) || 0).toFixed(2)}`;
}

function formatearFechaVencimiento15Dias(timestamp) {
  const base = Number(timestamp) || Date.now();
  const vencimiento = new Date(base + 15 * 24 * 60 * 60 * 1000);
  return vencimiento.toLocaleDateString("es-VE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function configurarPestanas() {
  const botones = document.querySelectorAll(".tab-btn");
  const paneles = document.querySelectorAll(".tab-panel");

  botones.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = "tab-" + btn.dataset.tab;
      botones.forEach((b) => b.classList.remove("active"));
      paneles.forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      const panelActivo = document.getElementById(targetId);
      if (panelActivo) {
        panelActivo.classList.add("active");
      }
      if (btn.dataset.tab === "pedidos") {
        renderFormularioCombos();
      }
      if (btn.dataset.tab === "precios") {
        renderSeccionPrecios();
      }
      if (btn.dataset.tab === "compras") {
        renderSeccionCompras();
      }
      if (btn.dataset.tab === "entregas") {
        renderSeccionEntregas();
      }
    });
  });
}

function crearOpcionesAroma(seleccionado = "Pino") {
  return AROMAS_DESINFECTANTE.map(
    (aroma) => `<option value="${aroma}" ${aroma === seleccionado ? "selected" : ""}>${aroma}</option>`
  ).join("");
}

function renderFormularioProductos() {
  const contenedor = document.getElementById("listaProductosForm");
  contenedor.innerHTML = CATALOGO_PRODUCTOS.map((prod) => {
    const selectorAroma = prod.tieneAroma
      ? `<select id="aroma-${prod.id}" class="aroma-select" aria-label="Aroma de ${prod.nombre}">
           ${crearOpcionesAroma("Pino")}
         </select>`
      : "";

    return `
      <div class="product-row">
        <div class="product-info">
          <span class="product-name">${prod.nombre}</span>
          ${selectorAroma}
        </div>
        <div class="qty-controls">
          <button type="button" class="qty-btn" data-action="dec" data-target="prod-${prod.id}" aria-label="Restar ${prod.nombre}">-</button>
          <input
            type="number"
            id="prod-${prod.id}"
            class="qty-input prod-qty"
            data-prod-id="${prod.id}"
            min="0"
            step="1"
            value="0"
            inputmode="numeric"
          />
          <button type="button" class="qty-btn" data-action="inc" data-target="prod-${prod.id}" aria-label="Sumar ${prod.nombre}">+</button>
          <span class="unit-label">L</span>
        </div>
      </div>
    `;
  }).join("");
}

function renderFormularioCombos() {
  const contenedor = document.getElementById("listaCombosForm");
  contenedor.innerHTML = CATALOGO_COMBOS.map((combo) => {
    const precioVenta = obtenerPrecioVentaCombo(combo.id);
    const selectorAromaCombo = combo.incluyeDesinfectante
      ? `<div class="combo-aroma-wrap">
           <label for="aroma-combo-${combo.id}">Aroma desinfectante:</label>
           <select id="aroma-combo-${combo.id}" class="aroma-select">
             ${crearOpcionesAroma("Pino")}
           </select>
         </div>`
      : "";

    return `
      <div class="combo-row">
        <div class="combo-top">
          <span class="combo-title">${combo.nombre}</span>
          <span class="combo-price-tag">Venta: ${formatoUSD(precioVenta)}</span>
        </div>
        <p class="combo-detail">${combo.descripcion}</p>
        <div class="combo-bottom">
          ${selectorAromaCombo}
          <div class="qty-controls">
            <button type="button" class="qty-btn" data-action="dec" data-target="combo-${combo.id}" aria-label="Restar ${combo.nombre}">-</button>
            <input
              type="number"
              id="combo-${combo.id}"
              class="qty-input combo-qty"
              data-combo-id="${combo.id}"
              min="0"
              step="1"
              value="0"
              inputmode="numeric"
            />
            <button type="button" class="qty-btn" data-action="inc" data-target="combo-${combo.id}" aria-label="Sumar ${combo.nombre}">+</button>
            <span class="unit-label">und</span>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function renderSeccionPrecios() {
  const tbody = document.getElementById("cuerpoTablaPrecios");
  tbody.innerHTML = CATALOGO_PRODUCTOS.map((prod) => {
    const precios = obtenerPreciosProducto(prod.id);
    const ganancia = precios.venta - precios.compra;
    const claseMargen = ganancia < 0 ? "margin-pill negativo" : "margin-pill";

    return `
      <tr data-prod-row="${prod.id}">
        <td><strong>${prod.nombre}</strong></td>
        <td>
          <input
            type="number"
            class="price-input input-compra"
            data-prod-id="${prod.id}"
            min="0"
            step="0.01"
            value="${precios.compra.toFixed(2)}"
            inputmode="decimal"
            aria-label="Precio de compra de ${prod.nombre}"
          />
        </td>
        <td>
          <input
            type="number"
            class="price-input input-venta"
            data-prod-id="${prod.id}"
            min="0"
            step="0.01"
            value="${precios.venta.toFixed(2)}"
            inputmode="decimal"
            aria-label="Precio de venta de ${prod.nombre}"
          />
        </td>
        <td>
          <span class="${claseMargen}" id="margen-${prod.id}">${formatoUSD(ganancia)}</span>
        </td>
      </tr>
    `;
  }).join("");

  const combosGrid = document.getElementById("listaCombosPrecios");
  combosGrid.innerHTML = CATALOGO_COMBOS.map((combo) => {
    const ventaCombo = obtenerPrecioVentaCombo(combo.id);
    return `
      <div class="combo-price-card">
        <div class="combo-top">
          <span class="combo-title">${combo.nombre}</span>
          <span class="combo-price-tag">${formatoUSD(ventaCombo)}</span>
        </div>
        <p class="combo-detail">${combo.descripcion}</p>
        <label>
          <span>Precio de venta del combo ($):</span>
          <input
            type="number"
            class="price-input input-combo-venta"
            data-combo-id="${combo.id}"
            min="0"
            step="0.01"
            value="${ventaCombo.toFixed(2)}"
            inputmode="decimal"
          />
        </label>
      </div>
    `;
  }).join("");
}

function actualizarMargenesEnVivo() {
  CATALOGO_PRODUCTOS.forEach((prod) => {
    const compraInp = document.querySelector(`.input-compra[data-prod-id="${prod.id}"]`);
    const ventaInp = document.querySelector(`.input-venta[data-prod-id="${prod.id}"]`);
    const pill = document.getElementById(`margen-${prod.id}`);
    if (!compraInp || !ventaInp || !pill) return;

    const compra = parseFloat(compraInp.value) || 0;
    const venta = parseFloat(ventaInp.value) || 0;
    const diff = venta - compra;
    pill.textContent = formatoUSD(diff);
    pill.classList.toggle("negativo", diff < 0);
  });
}

function guardarPreciosDesdeFormulario(e) {
  e.preventDefault();
  const msgEl = document.getElementById("mensajePrecios");

  const nuevosPreciosProd = {};
  CATALOGO_PRODUCTOS.forEach((prod) => {
    const compraInp = document.querySelector(`.input-compra[data-prod-id="${prod.id}"]`);
    const ventaInp = document.querySelector(`.input-venta[data-prod-id="${prod.id}"]`);
    const compra = Math.max(0, parseFloat(compraInp.value) || 0);
    const venta = Math.max(0, parseFloat(ventaInp.value) || 0);
    nuevosPreciosProd[prod.id] = { compra, venta };
  });

  const nuevosPreciosComb = {};
  CATALOGO_COMBOS.forEach((combo) => {
    const comboInp = document.querySelector(`.input-combo-venta[data-combo-id="${combo.id}"]`);
    const venta = Math.max(0, parseFloat(comboInp.value) || 0);
    nuevosPreciosComb[combo.id] = { venta };
  });

  estadoApp.preciosProductos = nuevosPreciosProd;
  estadoApp.preciosCombos = nuevosPreciosComb;
  guardarEstado();
  renderSeccionPrecios();
  renderFormularioCombos();
  renderSeccionCompras();
  renderSeccionEntregas();

  msgEl.textContent = "Precios de compra, venta y combos guardados correctamente.";
  setTimeout(() => {
    if (msgEl.textContent.startsWith("Precios de compra")) {
      msgEl.textContent = "";
    }
  }, 3500);
}

function restaurarPreciosPorDefecto() {
  estadoApp.preciosProductos = crearPreciosProductosPorDefecto();
  estadoApp.preciosCombos = crearPreciosCombosPorDefecto();
  guardarEstado();
  renderSeccionPrecios();
  renderFormularioCombos();
  renderSeccionCompras();
  renderSeccionEntregas();
  const msgEl = document.getElementById("mensajePrecios");
  msgEl.textContent = "Precios restaurados a los valores por defecto.";
  setTimeout(() => {
    if (msgEl.textContent.startsWith("Precios restaurados")) {
      msgEl.textContent = "";
    }
  }, 3500);
}

function calcularRequerimientosCompra() {
  const porProducto = {};
  CATALOGO_PRODUCTOS.forEach((prod) => {
    porProducto[prod.id] = {
      id: prod.id,
      nombre: prod.nombre,
      sueltos: 0,
      porCombos: 0,
      totalLitros: 0
    };
  });

  const aromasDesinfectante = {};
  AROMAS_DESINFECTANTE.forEach((aroma) => {
    aromasDesinfectante[aroma] = 0;
  });

  const combosConteo = {};
  CATALOGO_COMBOS.forEach((combo) => {
    combosConteo[combo.id] = {
      id: combo.id,
      nombre: combo.nombre,
      cantidad: 0
    };
  });

  let totalCombos = 0;

  estadoApp.pedidos.forEach((pedido) => {
    (pedido.productos || []).forEach((item) => {
      const cant = Number(item.cantidad) || 0;
      if (!porProducto[item.productoId]) return;
      porProducto[item.productoId].sueltos += cant;
      porProducto[item.productoId].totalLitros += cant;

      if (item.productoId === "desinfectante" && item.aroma && aromasDesinfectante[item.aroma] !== undefined) {
        aromasDesinfectante[item.aroma] += cant;
      }
    });

    (pedido.combos || []).forEach((comboPedido) => {
      const cantCombo = Number(comboPedido.cantidad) || 0;
      if (cantCombo <= 0) return;

      totalCombos += cantCombo;
      if (combosConteo[comboPedido.comboId]) {
        combosConteo[comboPedido.comboId].cantidad += cantCombo;
      }

      const defCombo = CATALOGO_COMBOS.find((c) => c.id === comboPedido.comboId);
      const mapaLitros = comboPedido.litrosPorProducto || (defCombo ? defCombo.litrosPorProducto : {});

      Object.entries(mapaLitros).forEach(([prodId, litrosPorUnd]) => {
        if (!porProducto[prodId]) return;
        const litrosAportados = cantCombo * (Number(litrosPorUnd) || 0);
        porProducto[prodId].porCombos += litrosAportados;
        porProducto[prodId].totalLitros += litrosAportados;

        if (prodId === "desinfectante" && litrosAportados > 0) {
          const aromaElegido = comboPedido.aromaDesinfectante || "Pino";
          if (aromasDesinfectante[aromaElegido] !== undefined) {
            aromasDesinfectante[aromaElegido] += litrosAportados;
          }
        }
      });
    });
  });

  let inversionTotal = 0;
  let litrosTotalesGeneral = 0;

  const filas = CATALOGO_PRODUCTOS.map((prod) => {
    const info = porProducto[prod.id];
    const precios = obtenerPreciosProducto(prod.id);
    const gastoProducto = info.totalLitros * precios.compra;
    inversionTotal += gastoProducto;
    litrosTotalesGeneral += info.totalLitros;

    return {
      ...info,
      precioCompra: precios.compra,
      gastoProducto
    };
  });

  return {
    filas,
    inversionTotal,
    litrosTotalesGeneral,
    totalCombos,
    aromasDesinfectante,
    combosConteo: Object.values(combosConteo)
  };
}

function renderSeccionCompras() {
  const resumen = calcularRequerimientosCompra();

  document.getElementById("totalInversionGeneral").textContent = formatoUSD(resumen.inversionTotal);
  document.getElementById("totalLitrosGeneral").textContent = `${resumen.litrosTotalesGeneral} L`;
  document.getElementById("totalCombosPedidos").textContent = `${resumen.totalCombos} ${resumen.totalCombos === 1 ? "combo" : "combos"}`;

  const tbody = document.getElementById("cuerpoTablaCompras");
  tbody.innerHTML = resumen.filas
    .map((f) => {
      return `
        <tr>
          <td><strong>${f.nombre}</strong></td>
          <td>${f.sueltos} L</td>
          <td>${f.porCombos} L</td>
          <td><strong>${f.totalLitros} L</strong></td>
          <td>${formatoUSD(f.precioCompra)}</td>
          <td><strong>${formatoUSD(f.gastoProducto)}</strong></td>
        </tr>
      `;
    })
    .join("");

  const aromasEl = document.getElementById("resumenAromasCompras");
  aromasEl.innerHTML = AROMAS_DESINFECTANTE.map((aroma) => {
    const litrosAroma = resumen.aromasDesinfectante[aroma] || 0;
    return `
      <div class="breakdown-item">
        <span>${aroma}</span>
        <strong>${litrosAroma} L</strong>
      </div>
    `;
  }).join("");

  const combosEl = document.getElementById("resumenCombosCompras");
  combosEl.innerHTML = resumen.combosConteo.map((c) => {
    return `
      <div class="breakdown-item">
        <span>${c.nombre}</span>
        <strong>${c.cantidad} und</strong>
      </div>
    `;
  }).join("");
}

function calcularTotalVentaPedido(pedido) {
  let total = 0;

  (pedido.productos || []).forEach((item) => {
    const precios = obtenerPreciosProducto(item.productoId);
    total += (Number(item.cantidad) || 0) * precios.venta;
  });

  (pedido.combos || []).forEach((combo) => {
    const precioActual = obtenerPrecioVentaCombo(combo.comboId);
    const precioUnitario = Number.isFinite(Number(precioActual))
      ? precioActual
      : (Number(combo.precioVentaUnitario) || 0);
    total += (Number(combo.cantidad) || 0) * precioUnitario;
  });

  return total;
}

function alternarEstadoEntrega(idPedido) {
  const pedido = estadoApp.pedidos.find((p) => p.id === idPedido);
  if (!pedido) return;
  pedido.estado = pedido.estado === "entregado" ? "pendiente" : "entregado";
  guardarEstado();
  renderPedidosGuardados();
  renderSeccionEntregas();
}

function alternarEstadoCobro(idPedido) {
  const pedido = estadoApp.pedidos.find((p) => p.id === idPedido);
  if (!pedido) return;
  pedido.estadoCobro = pedido.estadoCobro === "cobrado" ? "deuda" : "cobrado";
  guardarEstado();
  renderPedidosGuardados();
  renderSeccionEntregas();
}

function renderSeccionEntregas() {
  let totalPorCobrar = 0;
  let totalCobrado = 0;
  let deudasCount = 0;

  const pedidosConMonto = estadoApp.pedidos.map((pedido) => {
    const norm = normalizarPedido(pedido);
    const montoVenta = calcularTotalVentaPedido(norm);
    if (norm.estadoCobro === "cobrado") {
      totalCobrado += montoVenta;
    } else {
      totalPorCobrar += montoVenta;
      deudasCount += 1;
    }
    return { ...norm, montoVenta };
  });

  document.getElementById("totalPorCobrar").textContent = formatoUSD(totalPorCobrar);
  document.getElementById("totalCobrado").textContent = formatoUSD(totalCobrado);
  document.getElementById("cantidadPendientes").textContent = String(deudasCount);

  const filtrados = pedidosConMonto.filter((p) => {
    if (filtroActualEntregas === "deuda") return p.estadoCobro !== "cobrado";
    if (filtroActualEntregas === "pendiente_entrega") return p.estado !== "entregado";
    if (filtroActualEntregas === "cobrado") return p.estadoCobro === "cobrado";
    return true;
  });

  const contenedor = document.getElementById("listaEntregasDeudores");
  if (filtrados.length === 0) {
    contenedor.innerHTML = `<p class="empty-state">No hay pedidos que coincidan con este filtro.</p>`;
    return;
  }

  contenedor.innerHTML = filtrados
    .map((p) => {
      const esEntregado = p.estado === "entregado";
      const esCobrado = p.estadoCobro === "cobrado";

      const badgeEntregaClass = esEntregado ? "badge-entregado" : "badge-pendiente";
      const textoEntrega = esEntregado ? "Entregado" : "Pendiente entrega";

      const badgeCobroClass = esCobrado ? "badge-cobrado" : "badge-deuda";
      const textoCobro = esCobrado ? "Cobrado" : "Deuda (Por cobrar)";

      const montoClass = esCobrado ? "delivery-amount pagado" : "delivery-amount";
      const textoBtnEntrega = esEntregado ? "Marcar Pendiente entrega" : "Marcar Entregado";
      const textoBtnCobro = esCobrado ? "Marcar como Deuda" : "Marcar Cobrado";
      const btnCobroClass = esCobrado ? "btn-toggle-cobro marcar-deuda" : "btn-toggle-cobro";

      const vencimientoHtml = !esCobrado
        ? `<span class="plazo-info">Plazo 15 días vence: ${formatearFechaVencimiento15Dias(p.timestamp)}</span>`
        : "";

      const notaHtml = p.notas ? `<p class="combo-detail">Nota: ${p.notas}</p>` : "";

      return `
        <article class="delivery-card ${!esCobrado ? "es-deuda" : ""}">
          <div>
            <div class="delivery-top">
              <div>
                <span class="order-client">${p.cliente}</span>
                <div class="badges-row">
                  <span class="badge-estado ${badgeEntregaClass}">${textoEntrega}</span>
                  <span class="badge-cobro ${badgeCobroClass}">${textoCobro}</span>
                </div>
                ${vencimientoHtml}
              </div>
              <span class="${montoClass}">${formatoUSD(p.montoVenta)}</span>
            </div>
            <p class="order-items" style="margin-top:8px;"><strong>Entregar:</strong> ${formatearDetallePedido(p)}</p>
            ${notaHtml}
          </div>
          <div class="delivery-actions">
            <div class="delivery-buttons-group">
              <button type="button" class="btn-toggle-estado" data-toggle-entrega-id="${p.id}">${textoBtnEntrega}</button>
              <button type="button" class="${btnCobroClass}" data-toggle-cobro-id="${p.id}">${textoBtnCobro}</button>
            </div>
            <span class="order-meta">${p.fechaHora}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function configurarBotonesCantidad() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn");
    if (!btn) return;

    const input = document.getElementById(btn.dataset.target);
    if (!input) return;

    const actual = parseInt(input.value, 10) || 0;
    if (btn.dataset.action === "inc") {
      input.value = actual + 1;
    } else if (btn.dataset.action === "dec") {
      input.value = Math.max(0, actual - 1);
    }
  });
}

function limpiarFormulario() {
  document.getElementById("nombreCliente").value = "";
  document.getElementById("estadoPedido").value = "pendiente";
  document.getElementById("estadoCobro").value = "deuda";
  document.getElementById("notasPedido").value = "";

  document.querySelectorAll(".prod-qty, .combo-qty").forEach((inp) => {
    inp.value = "0";
  });

  document.querySelectorAll(".aroma-select").forEach((sel) => {
    sel.value = "Pino";
  });
}

function manejarEnvioPedido(e) {
  e.preventDefault();
  const msgEl = document.getElementById("mensajeEstado");
  const nombre = document.getElementById("nombreCliente").value.trim();
  const estado = document.getElementById("estadoPedido").value;
  const estadoCobro = document.getElementById("estadoCobro").value;
  const notas = document.getElementById("notasPedido").value.trim();

  if (!nombre) {
    msgEl.textContent = "Por favor escribe el nombre del cliente.";
    return;
  }

  const productosPedidos = [];
  CATALOGO_PRODUCTOS.forEach((prod) => {
    const qtyInput = document.getElementById(`prod-${prod.id}`);
    const cantidad = parseInt(qtyInput.value, 10) || 0;
    if (cantidad > 0) {
      const aromaSelect = prod.tieneAroma ? document.getElementById(`aroma-${prod.id}`) : null;
      productosPedidos.push({
        productoId: prod.id,
        nombre: prod.nombre,
        cantidad,
        aroma: aromaSelect ? aromaSelect.value : null
      });
    }
  });

  const combosPedidos = [];
  CATALOGO_COMBOS.forEach((combo) => {
    const qtyInput = document.getElementById(`combo-${combo.id}`);
    const cantidad = parseInt(qtyInput.value, 10) || 0;
    if (cantidad > 0) {
      const aromaSelect = combo.incluyeDesinfectante
        ? document.getElementById(`aroma-combo-${combo.id}`)
        : null;
      combosPedidos.push({
        comboId: combo.id,
        nombre: combo.nombre,
        cantidad,
        precioVentaUnitario: obtenerPrecioVentaCombo(combo.id),
        aromaDesinfectante: aromaSelect ? aromaSelect.value : null,
        litrosPorProducto: { ...combo.litrosPorProducto }
      });
    }
  });

  if (productosPedidos.length === 0 && combosPedidos.length === 0) {
    msgEl.textContent = "Agrega al menos 1 litro de algún producto o 1 combo antes de guardar.";
    return;
  }

  const ahora = Date.now();
  const nuevoPedido = {
    id: "ped_" + ahora,
    timestamp: ahora,
    cliente: nombre,
    estado,
    estadoCobro,
    notas,
    fechaHora: new Date(ahora).toLocaleString("es-VE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }),
    productos: productosPedidos,
    combos: combosPedidos
  };

  estadoApp.pedidos.unshift(nuevoPedido);
  guardarEstado();
  renderPedidosGuardados();
  renderSeccionCompras();
  renderSeccionEntregas();
  limpiarFormulario();

  msgEl.textContent = `Pedido de "${nombre}" guardado correctamente.`;
  setTimeout(() => {
    if (msgEl.textContent.startsWith("Pedido de")) {
      msgEl.textContent = "";
    }
  }, 3500);
}

function eliminarPedido(idPedido) {
  estadoApp.pedidos = estadoApp.pedidos.filter((p) => p.id !== idPedido);
  guardarEstado();
  renderPedidosGuardados();
  renderSeccionCompras();
  renderSeccionEntregas();
}

function formatearDetallePedido(pedido) {
  const partes = [];

  pedido.productos.forEach((item) => {
    const detalleAroma = item.aroma ? ` (${item.aroma})` : "";
    partes.push(`${item.cantidad} L ${item.nombre}${detalleAroma}`);
  });

  pedido.combos.forEach((combo) => {
    const detalleAroma = combo.aromaDesinfectante ? ` · Aroma: ${combo.aromaDesinfectante}` : "";
    partes.push(`${combo.cantidad}x ${combo.nombre}${detalleAroma}`);
  });

  return partes.join(" · ");
}

function renderPedidosGuardados() {
  const contenedor = document.getElementById("listaPedidosGuardados");
  const contador = document.getElementById("contadorPedidos");

  const total = estadoApp.pedidos.length;
  contador.textContent = `${total} ${total === 1 ? "pedido guardado" : "pedidos guardados"}`;

  if (total === 0) {
    contenedor.innerHTML = `<p class="empty-state">Aún no hay pedidos registrados. ¡Anota el primero a la izquierda!</p>`;
    return;
  }

  contenedor.innerHTML = estadoApp.pedidos
    .map((pedido) => {
      const norm = normalizarPedido(pedido);
      const badgeClass = norm.estado === "entregado" ? "badge-entregado" : "badge-pendiente";
      const textoEstado = norm.estado === "entregado" ? "Entregado" : "Pendiente";
      const badgeCobroClass = norm.estadoCobro === "cobrado" ? "badge-cobrado" : "badge-deuda";
      const textoCobro = norm.estadoCobro === "cobrado" ? "Cobrado" : "Deuda";
      const notaHtml = norm.notas ? `<p class="combo-detail">Nota: ${norm.notas}</p>` : "";

      return `
        <article class="order-card">
          <div class="order-card-head">
            <span class="order-client">${norm.cliente}</span>
            <div class="badges-row" style="margin-top:0;">
              <span class="badge-estado ${badgeClass}">${textoEstado}</span>
              <span class="badge-cobro ${badgeCobroClass}">${textoCobro}</span>
            </div>
          </div>
          <p class="order-items">${formatearDetallePedido(norm)}</p>
          ${notaHtml}
          <div class="order-meta">
            <span>${norm.fechaHora}</span>
            <button type="button" class="btn-delete" data-delete-id="${norm.id}">Eliminar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  configurarPestanas();
  renderFormularioProductos();
  renderFormularioCombos();
  renderSeccionPrecios();
  renderSeccionCompras();
  renderSeccionEntregas();
  configurarBotonesCantidad();
  renderPedidosGuardados();

  document.getElementById("btnExportarDatos").addEventListener("click", exportarRespaldoJSON);

  document.getElementById("formPedido").addEventListener("submit", manejarEnvioPedido);
  document.getElementById("btnLimpiarForm").addEventListener("click", () => {
    limpiarFormulario();
    document.getElementById("mensajeEstado").textContent = "";
  });

  document.getElementById("formPrecios").addEventListener("submit", guardarPreciosDesdeFormulario);
  document.getElementById("btnRestaurarPrecios").addEventListener("click", restaurarPreciosPorDefecto);
  document.getElementById("cuerpoTablaPrecios").addEventListener("input", actualizarMargenesEnVivo);

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      filtroActualEntregas = btn.dataset.filtro;
      renderSeccionEntregas();
    });
  });

  document.getElementById("listaEntregasDeudores").addEventListener("click", (e) => {
    const btnEntrega = e.target.closest("[data-toggle-entrega-id]");
    if (btnEntrega) {
      alternarEstadoEntrega(btnEntrega.dataset.toggleEntregaId);
      return;
    }

    const btnCobro = e.target.closest("[data-toggle-cobro-id]");
    if (btnCobro) {
      alternarEstadoCobro(btnCobro.dataset.toggleCobroId);
    }
  });

  document.getElementById("listaPedidosGuardados").addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-delete");
    if (!btn) return;
    eliminarPedido(btn.dataset.deleteId);
  });
});