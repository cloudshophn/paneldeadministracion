import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getDatabase, ref, onValue, get, update, remove } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-database.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";
import { departamentosYCiudades } from "./red.js";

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
const database = getDatabase(app);
const auth = getAuth(app);

// Variables globales
let allSellers = [];
let allProducts = [];
let filteredSellers = [];
let currentUser = null;

// Elementos del DOM
const sellersGrid = document.getElementById('sellersGrid');
const sellersCount = document.getElementById('sellersCount');
const totalProductsCount = document.getElementById('totalProductsCount');
const sellerSearchInput = document.getElementById('sellerSearchInput');
const sellerDepartamentoFilter = document.getElementById('sellerDepartamentoFilter');
const sellerCiudadFilter = document.getElementById('sellerCiudadFilter');
const sellerApplyFilters = document.getElementById('sellerApplyFilters');
const sellerClearFilters = document.getElementById('sellerClearFilters');
const sellerSearchButton = document.querySelector('.sellers-search-button');

// Crear botón de limpiar búsqueda
function createSellerClearSearchButton() {
    const existingClearBtn = document.querySelector('.sellers-search-clear');
    if (existingClearBtn) {
        existingClearBtn.remove();
    }
    
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'sellers-search-clear';
    clearButton.innerHTML = '<i class="fas fa-times"></i>';
    
    clearButton.addEventListener('click', () => {
        sellerSearchInput.value = '';
        clearButton.style.display = 'none';
        applySellerFilters();
    });
    
    const searchContainer = document.querySelector('.sellers-search-container');
    if (searchContainer) {
        searchContainer.appendChild(clearButton);
    }
    
    sellerSearchInput.addEventListener('input', function() {
        clearButton.style.display = this.value ? 'block' : 'none';
        applySellerFilters();
    });
}

// Cargar departamentos y ciudades en los filtros
function loadSellerLocationFilters() {
    sellerDepartamentoFilter.innerHTML = '<option value="">Todos los departamentos</option>';
    Object.keys(departamentosYCiudades).forEach(depto => {
        const option = document.createElement('option');
        option.value = depto;
        option.textContent = depto;
        sellerDepartamentoFilter.appendChild(option);
    });

    sellerDepartamentoFilter.addEventListener('change', function() {
        const selectedDepto = this.value;
        sellerCiudadFilter.innerHTML = '<option value="">Todas las ciudades</option>';
        
        if (selectedDepto && departamentosYCiudades[selectedDepto]) {
            departamentosYCiudades[selectedDepto].forEach(ciudad => {
                const option = document.createElement('option');
                option.value = ciudad;
                option.textContent = ciudad;
                sellerCiudadFilter.appendChild(option);
            });
        }
        applySellerFilters();
    });
}

// Cargar todos los vendedores desde Firebase
function loadAllSellers(canEdit) {
    showSellersLoadingMessage();
    
    const sellersRef = ref(database, 'sellers');
    
    onValue(sellersRef, async (snapshot) => {
        allSellers = [];
        
        if (snapshot.exists()) {
            const sellersData = snapshot.val();
            
            Object.keys(sellersData).forEach(uid => {
                const sellerData = sellersData[uid];
                if (sellerData && typeof sellerData === 'object') {
                    allSellers.push({
                        uid: uid,
                        ...sellerData
                    });
                }
            });
            
            await loadAllProducts();
            applySellerFilters(canEdit);
        } else {
            showNoSellersMessage();
        }
    }, (error) => {
        console.error('Error al cargar vendedores:', error);
        showSellersErrorMessage('Error al cargar los vendedores');
    });
}

// Cargar todos los productos para contar por vendedor
async function loadAllProducts() {
    try {
        const productsRef = ref(database, 'productsbylocation');
        const suspendedProductsRef = ref(database, 'suspendedsellers');
        
        allProducts = [];
        
        // Cargar productos desde productsbylocation
        const productsSnapshot = await get(productsRef);
        if (productsSnapshot.exists()) {
            const data = productsSnapshot.val();
            Object.keys(data).forEach(departamento => {
                if (typeof data[departamento] === 'object') {
                    Object.keys(data[departamento]).forEach(ciudad => {
                        if (typeof data[departamento][ciudad] === 'object') {
                            Object.keys(data[departamento][ciudad]).forEach(proid => {
                                const productData = data[departamento][ciudad][proid];
                                if (productData && typeof productData === 'object') {
                                    allProducts.push({
                                        proid: proid,
                                        departamento: departamento,
                                        ciudad: ciudad,
                                        status: 'active',
                                        ...productData
                                    });
                                }
                            });
                        }
                    });
                }
            });
        }

        // Cargar productos desde suspendedsellers
        const suspendedSnapshot = await get(suspendedProductsRef);
        if (suspendedSnapshot.exists()) {
            const suspendedData = suspendedSnapshot.val();
            Object.keys(suspendedData).forEach(departamento => {
                if (typeof suspendedData[departamento] === 'object') {
                    Object.keys(suspendedData[departamento]).forEach(ciudad => {
                        if (typeof suspendedData[departamento][ciudad] === 'object') {
                            Object.keys(suspendedData[departamento][ciudad]).forEach(proid => {
                                const productData = suspendedData[departamento][ciudad][proid];
                                if (productData && typeof productData === 'object') {
                                    allProducts.push({
                                        proid: proid,
                                        departamento: departamento,
                                        ciudad: ciudad,
                                        status: 'suspended',
                                        ...productData
                                    });
                                }
                            });
                        }
                    });
                }
            });
        }
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

// Contar productos por vendedor
function countProductsBySeller(uid) {
    if (!allProducts.length) return 0;
    return allProducts.filter(product => product.uid === uid).length;
}

// Verificar el estado del vendedor
async function getSellerStatus(uid, departamento, ciudad) {
    const activeRef = ref(database, `productsbylocation/${departamento}/${ciudad}`);
    const suspendedRef = ref(database, `suspendedsellers/${departamento}/${ciudad}`);
    
    const activeSnapshot = await get(activeRef);
    const suspendedSnapshot = await get(suspendedRef);
    
    let hasActiveProducts = false;
    let hasSuspendedProducts = false;
    
    if (activeSnapshot.exists()) {
        const activeData = activeSnapshot.val();
        hasActiveProducts = Object.values(activeData).some(product => product.uid === uid);
    }
    
    if (suspendedSnapshot.exists()) {
        const suspendedData = suspendedSnapshot.val();
        hasSuspendedProducts = Object.values(suspendedData).some(product => product.uid === uid);
    }
    
    if (hasActiveProducts && !hasSuspendedProducts) {
        return 'active';
    } else if (hasSuspendedProducts && !hasActiveProducts) {
        return 'suspended';
    } else if (hasActiveProducts && hasSuspendedProducts) {
        return 'mixed';
    } else {
        return 'no_products';
    }
}

// Mover productos entre nodos
async function toggleSellerProducts(seller, action) {
    if (!currentUser || !currentUser.email.endsWith('@cloudshop.com')) {
        alert('Error: No tienes permisos para realizar esta acción.');
        return;
    }

    const { uid, departamento, ciudad } = seller;
    try {
        const sourcePath = action === 'suspend' ? `productsbylocation/${departamento}/${ciudad}` : `suspendedsellers/${departamento}/${ciudad}`;
        const targetPath = action === 'suspend' ? `suspendedsellers/${departamento}/${ciudad}` : `productsbylocation/${departamento}/${ciudad}`;
        
        const sourceRef = ref(database, sourcePath);
        const sourceSnapshot = await get(sourceRef);
        
        if (!sourceSnapshot.exists()) {
            throw new Error('No se encontraron productos para mover');
        }
        
        const sourceData = sourceSnapshot.val();
        const productsToMove = Object.entries(sourceData).filter(([_, product]) => product.uid === uid);
        
        if (productsToMove.length === 0) {
            throw new Error('No se encontraron productos para este vendedor');
        }
        
        // Preparar actualizaciones por lotes
        const updates = {};
        for (const [proid, productData] of productsToMove) {
            // Añadir al nodo destino
            updates[`${targetPath}/${proid}`] = { ...productData, estado: action === 'suspend' ? 'suspended' : 'display' };
            // Eliminar del nodo origen
            updates[`${sourcePath}/${proid}`] = null;
        }
        
        // Ejecutar todas las actualizaciones de una vez
        await update(ref(database), updates);
        
        // Actualizar la lista de productos
        await loadAllProducts();
        applySellerFilters(currentUser?.email?.endsWith('@cloudshop.com') || false);
        
        alert(`Productos del vendedor ${seller.username} ${action === 'suspend' ? 'suspendidos' : 'activados'} exitosamente.`);
    } catch (error) {
        console.error(`Error al ${action === 'suspend' ? 'suspender' : 'activar'} productos:`, error);
        alert(`Error al ${action === 'suspend' ? 'suspender' : 'activar'} productos: ${error.message}`);
    }
}

// Mostrar mensaje de carga
function showSellersLoadingMessage() {
    sellersGrid.innerHTML = `
        <div class="sellers-loading-msg">
            <i class="fas fa-spinner fa-spin"></i> Cargando vendedores...
        </div>
    `;
}

// Mostrar mensaje cuando no hay vendedores
function showNoSellersMessage() {
    sellersGrid.innerHTML = `
        <div class="sellers-empty-msg">
            No hay vendedores registrados
        </div>
    `;
    sellersCount.textContent = '0';
    totalProductsCount.textContent = '0';
}

// Mostrar mensaje de error
function showSellersErrorMessage(message) {
    sellersGrid.innerHTML = `
        <div class="sellers-loading-msg" style="color: #dc3545;">
            <i class="fas fa-exclamation-circle"></i> ${message}
        </div>
    `;
}

// Normalizar texto para comparaciones
function normalizeText(text) {
    if (typeof text !== 'string') return '';
    return text.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

// Aplicar filtros a los vendedores
function applySellerFilters(canEdit) {
    const searchTerm = normalizeText(sellerSearchInput.value);
    const departamentoFilter = sellerDepartamentoFilter.value;
    const ciudadFilter = sellerCiudadFilter.value;
    
    filteredSellers = allSellers.filter(seller => {
        const matchesSearch = searchTerm === '' || 
                             normalizeText(seller.username || '').includes(searchTerm) ||
                             normalizeText(seller.email || '').includes(searchTerm);
        
        const matchesDepartamento = departamentoFilter === '' || 
                                  normalizeText(seller.departamento || '') === normalizeText(departamentoFilter);
        
        const matchesCiudad = ciudadFilter === '' || 
                             normalizeText(seller.ciudad || '') === normalizeText(ciudadFilter);
        
        return matchesSearch && matchesDepartamento && matchesCiudad;
    });
    
    sellersCount.textContent = filteredSellers.length;
    
    const totalProducts = filteredSellers.reduce((total, seller) => {
        return total + countProductsBySeller(seller.uid);
    }, 0);
    totalProductsCount.textContent = totalProducts;
    
    renderSellers(filteredSellers, canEdit);
}

// Renderizar vendedores con nuevo diseño de tarjetas
async function renderSellers(sellers, canEdit) {
    if (sellers.length === 0) {
        showNoSellersMessage();
        return;
    }
    
    // Limpiar el grid y evitar duplicación
    sellersGrid.innerHTML = '';
    
    for (const seller of sellers) {
        const productCount = countProductsBySeller(seller.uid);
        const emailDisplay = seller.email?.startsWith('//') ? seller.email.slice(2) : seller.email;
        const initial = seller.username ? seller.username.charAt(0).toUpperCase() : 'U';
        const status = await getSellerStatus(seller.uid, seller.departamento, seller.ciudad);
        
        // Crear tarjeta con diseño moderno y minimalista
        const sellerCard = document.createElement('div');
        sellerCard.className = 'seller-card-modern';
        sellerCard.innerHTML = `
            <div class="seller-card-header">
                <div class="seller-avatar-modern">
                    <span class="seller-initial">${initial}</span>
                </div>
                <div class="seller-badge">${productCount} productos</div>
            </div>
            
            <div class="seller-card-body">
                <h3 class="seller-name-modern">${sanitizeText(seller.username || 'Sin nombre')}</h3>
                <p class="seller-email-modern">${sanitizeText(emailDisplay || 'Sin email')}</p>
                
                <div class="seller-location-modern">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${sanitizeText(seller.departamento || 'N/A')}, ${sanitizeText(seller.ciudad || 'N/A')}</span>
                </div>
                
                <div class="seller-meta">
                    <div class="seller-meta-item">
                        <i class="fas fa-id-card"></i>
                        <span>UID: ${seller.uid.substring(0, 8)}...</span>
                    </div>
                    <div class="seller-meta-item">
                        <i class="fas fa-calendar-alt"></i>
                        <span>Registro: ${formatDate(seller.createdAt)}</span>
                    </div>
                </div>
            </div>
            
            <div class="seller-card-footer">
                ${canEdit ? `
                <button class="seller-btn-modern seller-btn-toggle${status === 'suspended' ? '-active' : ''}" data-uid="${seller.uid}" data-status="${status}" ${status === 'no_products' ? 'disabled' : ''}>
                    <i class="fas ${status === 'suspended' ? 'fa-check' : 'fa-ban'}"></i>
                    <span>${status === 'suspended' ? 'Activar' : 'Desactivar'}</span>
                </button>
                <button class="seller-btn-modern seller-btn-delete" data-uid="${seller.uid}">
                    <i class="fas fa-trash"></i>
                    <span>Eliminar</span>
                </button>
                ` : ''}
            </div>
            
            <div class="seller-card-wave"></div>
        `;
        
        sellersGrid.appendChild(sellerCard);
    }
    
    // Añadir event listeners a los botones de toggle
    if (canEdit) {
        document.querySelectorAll('.seller-btn-toggle, .seller-btn-toggle-active').forEach(button => {
            button.removeEventListener('click', handleToggleClick); // Evitar duplicación de listeners
            button.addEventListener('click', handleToggleClick);
        });
    }
}

// Manejar clic en el botón de toggle
function handleToggleClick() {
    const uid = this.dataset.uid;
    const status = this.dataset.status;
    const seller = allSellers.find(s => s.uid === uid);
    
    if (!seller) {
        alert('Error: No se encontró el vendedor.');
        return;
    }
    
    if (status === 'mixed') {
        alert('Error: El vendedor tiene productos en ambos nodos. Por favor, contacta al soporte técnico.');
        return;
    }
    
    const action = status === 'suspended' ? 'activate' : 'suspend';
    toggleSellerProducts(seller, action);
}

// Formatear fecha
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-HN');
    } catch (error) {
        return 'N/A';
    }
}

// Sanitizar texto para prevenir XSS
function sanitizeText(text) {
    if (typeof text !== 'string') return 'N/A';
    return text.replace(/[<>"'&]/g, '');
}

// Inicializar la aplicación
function init() {
    // Crear botón de limpiar búsqueda
    createSellerClearSearchButton();
    
    // Cargar filtros de ubicación
    loadSellerLocationFilters();
    
    // Event listeners para filtros
    sellerSearchInput.addEventListener('input', applySellerFilters);
    sellerSearchButton.addEventListener('click', applySellerFilters);
    sellerDepartamentoFilter.addEventListener('change', applySellerFilters);
    sellerCiudadFilter.addEventListener('change', applySellerFilters);
    
    sellerApplyFilters.addEventListener('click', applySellerFilters);
    
    sellerClearFilters.addEventListener('click', () => {
        sellerSearchInput.value = '';
        sellerDepartamentoFilter.value = '';
        sellerCiudadFilter.value = '';
        
        const clearButton = document.querySelector('.sellers-search-clear');
        if (clearButton) {
            clearButton.style.display = 'none';
        }
        
        applySellerFilters(currentUser?.email?.endsWith('@cloudshop.com') || false);
    });
    
    // Verificar autenticación y cargar vendedores
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        const canEdit = user?.email?.endsWith('@cloudshop.com') || false;
        loadAllSellers(canEdit);
    });
}

// Iniciar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}