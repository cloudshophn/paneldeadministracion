import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getDatabase, ref, get, set, onValue } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBJi-ve8Z1v6IGaa-4F0135AIAabdISPx8",
  authDomain: "sajsajndhbshaihbaksjsdnsjahius.firebaseapp.com",
  projectId: "sajsajndhbshaihbaksjsdnsjahius",
  storageBucket: "sajsajndhbshaihbaksjsdnsjahius.appspot.com",
  messagingSenderId: "923009709693",
  appId: "1:923009709693:web:abde872e5878909b556314",
  measurementId: "G-NG78JB2DLE"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// Elementos del DOM
const ordersTableBody = document.querySelector('#pendingOrders .orders-table tbody');
const activeOrdersTableBody = document.querySelector('#activeOrders .orders-table tbody');
const deliveredOrdersTableBody = document.querySelector('#deliveredOrders .orders-table tbody');
const shippedOrdersTableBody = document.querySelector('#shippedOrders .orders-table tbody');
const cancelledOrdersTableBody = document.querySelector('#cancelledOrders .orders-table tbody');
const pendingNoOrdersMessage = document.querySelector('#pendingOrders .no-orders-message');
const activeNoOrdersMessage = document.querySelector('#activeOrders .no-orders-message');
const deliveredNoOrdersMessage = document.querySelector('#deliveredOrders .no-orders-message');
const shippedNoOrdersMessage = document.querySelector('#shippedOrders .no-orders-message');
const cancelledNoOrdersMessage = document.querySelector('#cancelledOrders .no-orders-message');
const orderSearch = document.getElementById('order-search');
const statusFilter = document.getElementById('status-filter');
const editOrderModal = document.getElementById('edit-order-modal');
const editOrderForm = document.getElementById('edit-order-form');
const editOrderId = document.getElementById('edit-order-id');
const editOrderStatus = document.getElementById('edit-order-status');
const closeEditModal = document.querySelector('.close-edit-modal');
const cancelEditButton = document.querySelector('.btn-cancel');

// Función para formatear precios
function formatPrice(price) {
  return `L ${parseFloat(price).toFixed(2)}`;
}

// Función para sanitizar texto
function sanitizeText(text) {
  if (typeof text !== 'string') return 'N/A';
  return text.replace(/[<>"'&]/g, '');
}

// Obtener datos del producto y vendedor
async function getProductDetails(proid) {
  try {
    const snapshot = await get(ref(db, 'productsbylocation'));
    const data = snapshot.val() || {};
    
    for (const departamento of Object.values(data)) {
      for (const ciudad of Object.values(departamento)) {
        if (ciudad[proid]) {
          return {
            seller: ciudad[proid].username || ciudad[proid].uid || 'Desconocido',
            name: sanitizeText(ciudad[proid].nombre) || 'Sin nombre',
            price: parseFloat(ciudad[proid].precio) || 0,
            commission: parseFloat(ciudad[proid].comision) || 0
          };
        }
      }
    }
    return { seller: 'Desconocido', name: 'No encontrado', price: 0, commission: 0 };
  } catch (error) {
    console.error('Error al obtener detalles:', error);
    return { seller: 'Error', name: 'Error', price: 0, commission: 0 };
  }
}

// Renderizar órdenes optimizado
async function renderOrders(orders, tableBody, noOrdersMessage, statusFilter, canEdit) {
  tableBody.innerHTML = '';
  noOrdersMessage.style.display = 'none';

  if (!orders || Object.keys(orders).length === 0) {
    tableBody.innerHTML = '<tr class="empty-row"><td colspan="18">No hay órdenes</td></tr>';
    noOrdersMessage.style.display = 'block';
    return;
  }

  let index = 1;
  const ordersArray = Object.entries(orders);

  for (const [orderId, order] of ordersArray) {
    // Filtrar por estado
    if (statusFilter && order.status !== statusFilter) {
      continue;
    }

    const products = order.products || {};
    const proids = Object.keys(products);
    
    if (proids.length === 0) continue;

    // Obtener detalles de todos los productos en paralelo
    const productDetails = await Promise.all(
      proids.map(proid => getProductDetails(proid))
    );

    // Calcular precios, comisiones y subtotales para cada producto
    const prices = [];
    const commissions = [];
    const subtotals = [];

    productDetails.forEach((details, idx) => {
      const quantity = products[proids[idx]].quantity || 0;
      const deliveryCost = products[proids[idx]].deliveryCost || 0;

      // Calcular precio base y comisión por unidad
      const unitPrice = details.price;
      const unitCommission = details.price * details.commission;
      // Calcular totales considerando cantidad
      const totalPrice = unitPrice * quantity;
      const totalCommission = unitCommission * quantity;
      // Calcular subtotal por producto
      const subtotal = totalPrice + totalCommission + deliveryCost;

      prices.push(formatPrice(totalPrice));
      commissions.push(formatPrice(totalCommission));
      subtotals.push(formatPrice(subtotal));
    });

    // Añadir numeración a ProIDs, Nombres de productos, Vendedores, Precios, Comisiones y Subtotales
    const numberedProids = proids.map((proid, idx) => `${idx + 1}. ${proid}`).join('<br>');
    const numberedNames = productDetails.map((details, idx) => `${idx + 1}. ${details.name}`).join('<br>');
    const numberedSellers = productDetails.map((details, idx) => `${idx + 1}. ${details.seller}`).join('<br>');
    const numberedPrices = prices.map((price, idx) => `${idx + 1}. ${price}`).join('<br>');
    const numberedCommissions = commissions.map((commission, idx) => `${idx + 1}. ${commission}`).join('<br>');
    const numberedSubtotals = subtotals.map((subtotal, idx) => `${idx + 1}. ${subtotal}`).join('<br>');

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${index}</td>
      <td>${orderId}</td>
      <td>${numberedProids}</td>
      <td>${numberedNames}</td>
      <td>${numberedSellers}</td>
      <td>${numberedPrices}</td>
      <td>${numberedCommissions}</td>
      <td>${Object.values(products).map(p => p.quantity).join('<br>')}</td>
      <td>${Object.values(products).map(p => p.deliveryCost > 0 ? formatPrice(p.deliveryCost) : 'N/A').join('<br>')}</td>
      <td>${numberedSubtotals}</td>
      <td>${order.method || 'efectivo'}</td>
      <td>${sanitizeText(order.customer?.fullName) || 'N/A'}</td>
      <td>${sanitizeText(order.customer?.personalId) || 'N/A'}</td>
      <td>${sanitizeText(order.customer?.phoneNumber) || 'N/A'}</td>
      <td>${sanitizeText(order.customer?.emailReceipt) || 'N/A'}</td>
      <td>${sanitizeText(order.customer?.ubicacionResidencia) || 'N/A'}</td>
      <td>${order.status || 'pending'}</td>
      <td>
        ${canEdit ? `
        <button class="action-btn edit-btn" data-order-id="${orderId}">
          <i class="fas fa-edit"></i> Editar
        </button>
        ` : ''}
      </td>
    `;
    tableBody.appendChild(row);
    index++;
  }

  if (index === 1) {
    tableBody.innerHTML = '<tr class="empty-row"><td colspan="18">No hay órdenes</td></tr>';
    noOrdersMessage.style.display = 'block';
  }

  // Event listeners para botones de edición
  if (canEdit) {
    document.querySelectorAll('.edit-btn').forEach(button => {
      button.addEventListener('click', () => {
        editOrderId.value = button.dataset.orderId;
        editOrderStatus.value = orders[button.dataset.orderId].status || 'pending';
        editOrderModal.classList.add('show');
      });
    });
  }
}

// Cargar órdenes
function loadOrders(canEdit) {
  const ordersRef = ref(db, 'ordercash/orders');
  onValue(ordersRef, (snapshot) => {
    const orders = snapshot.val() || {};
    
    // Renderizar órdenes en cada sección según su estado
    renderOrders(orders, ordersTableBody, pendingNoOrdersMessage, 'pending', canEdit);
    renderOrders(orders, activeOrdersTableBody, activeNoOrdersMessage, 'confirmed', canEdit);
    renderOrders(orders, shippedOrdersTableBody, shippedNoOrdersMessage, 'shipped', canEdit);
    renderOrders(orders, deliveredOrdersTableBody, deliveredNoOrdersMessage, 'delivered', canEdit);
    renderOrders(orders, cancelledOrdersTableBody, cancelledNoOrdersMessage, 'cancelled', canEdit);
  }, (error) => {
    console.error('Error:', error);
    ordersTableBody.innerHTML = '<tr><td colspan="18">Error al cargar</td></tr>';
    activeOrdersTableBody.innerHTML = '<tr><td colspan="18">Error al cargar</td></tr>';
    shippedOrdersTableBody.innerHTML = '<tr><td colspan="18">Error al cargar</td></tr>';
    deliveredOrdersTableBody.innerHTML = '<tr><td colspan="18">Error al cargar</td></tr>';
    cancelledOrdersTableBody.innerHTML = '<tr><td colspan="18">Error al cargar</td></tr>';
  });
}

// Event listeners
orderSearch?.addEventListener('input', (e) => {
  const searchTerm = e.target.value.toLowerCase();
  document.querySelectorAll('#pendingOrders tbody tr, #activeOrders tbody tr, #shippedOrders tbody tr, #deliveredOrders tbody tr, #cancelledOrders tbody tr').forEach(row => {
    const orderId = row.querySelector('td:nth-child(2)').textContent.toLowerCase();
    row.style.display = orderId.includes(searchTerm) ? '' : 'none';
  });
});

statusFilter?.addEventListener('change', (e) => {
  const status = e.target.value;
  document.querySelectorAll('#pendingOrders tbody tr').forEach(row => {
    const rowStatus = row.querySelector('td:nth-child(17)').textContent.toLowerCase();
    row.style.display = !status || rowStatus === status ? '' : 'none';
  });
});

editOrderForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const orderId = editOrderId.value;
    const newStatus = editOrderStatus.value;
    
    // Actualizar en ordercash/orders
    await set(ref(db, `ordercash/orders/${orderId}/status`), newStatus);
    
    // Actualizar en myorderdetails
    await set(ref(db, `myorderdetails/${orderId}/status`), newStatus);
    
    editOrderModal.classList.remove('show');
  } catch (error) {
    console.error('Error:', error);
    alert('Error al actualizar');
  }
});

closeEditModal?.addEventListener('click', () => editOrderModal.classList.remove('show'));
cancelEditButton?.addEventListener('click', () => editOrderModal.classList.remove('show'));

// Autenticación
auth.onAuthStateChanged((user) => {
  const canEdit = user?.email?.endsWith('@cloudshop.com') || false;
  loadOrders(canEdit);
});