import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-database.js";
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
let allProducts = [];
let filteredProducts = [];

// Elementos del DOM
const productsTableBody = document.getElementById('productsTableBody');
const productsCount = document.getElementById('productsCount');
const productSearchInput = document.getElementById('productSearchInput');
const productRubroFilter = document.getElementById('productRubroFilter');
const productDepartamentoFilter = document.getElementById('productDepartamentoFilter');
const productCiudadFilter = document.getElementById('productCiudadFilter');
const productApplyFilters = document.getElementById('productApplyFilters');
const productClearFilters = document.getElementById('productClearFilters');
const productSearchButton = document.querySelector('.product-search-button');

// Crear botón de limpiar búsqueda
function createClearSearchButton() {
    // Eliminar botón existente si hay uno
    const existingClearBtn = document.querySelector('.product-search-clear');
    if (existingClearBtn) {
        existingClearBtn.remove();
    }
    
    // Crear botón de limpiar
    const clearButton = document.createElement('button');
    clearButton.type = 'button';
    clearButton.className = 'product-search-clear';
    clearButton.innerHTML = '<i class="fas fa-times"></i>';
    clearButton.style.cssText = `
        position: absolute;
        right: 35px;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        color: #6c757d;
        cursor: pointer;
        padding: 5px;
        display: none;
    `;
    
    // Añadir evento para limpiar búsqueda
    clearButton.addEventListener('click', () => {
        productSearchInput.value = '';
        clearButton.style.display = 'none';
        applyFilters();
    });
    
    // Insertar después del input de búsqueda
    const searchContainer = document.querySelector('.product-search-container');
    if (searchContainer) {
        searchContainer.appendChild(clearButton);
    }
    
    // Mostrar/ocultar botón según si hay texto
    productSearchInput.addEventListener('input', function() {
        clearButton.style.display = this.value ? 'block' : 'none';
    });
}

// Cargar departamentos y ciudades en los filtros
function loadLocationFilters() {
    // Cargar departamentos
    productDepartamentoFilter.innerHTML = '<option value="">Todos los departamentos</option>';
    Object.keys(departamentosYCiudades).forEach(depto => {
        const option = document.createElement('option');
        option.value = depto;
        option.textContent = depto;
        productDepartamentoFilter.appendChild(option);
    });

    // Cargar ciudades cuando se selecciona un departamento
    productDepartamentoFilter.addEventListener('change', function() {
        const selectedDepto = this.value;
        productCiudadFilter.innerHTML = '<option value="">Todas las ciudades</option>';
        
        if (selectedDepto && departamentosYCiudades[selectedDepto]) {
            departamentosYCiudades[selectedDepto].forEach(ciudad => {
                const option = document.createElement('option');
                option.value = ciudad;
                option.textContent = ciudad;
                productCiudadFilter.appendChild(option);
            });
        }
        applyFilters();
    });
}

// Cargar todos los productos desde Firebase
function loadAllProducts() {
    showLoadingMessage();
    
    const productsRef = ref(database, 'productsbylocation');
    
    onValue(productsRef, (snapshot) => {
        allProducts = [];
        
        if (snapshot.exists()) {
            const data = snapshot.val();
            
            // Recorrer la estructura anidada de productos
            Object.keys(data).forEach(departamento => {
                if (typeof data[departamento] === 'object') {
                    Object.keys(data[departamento]).forEach(ciudad => {
                        if (typeof data[departamento][ciudad] === 'object') {
                            Object.keys(data[departamento][ciudad]).forEach(proid => {
                                const productData = data[departamento][ciudad][proid];
                                
                                // Solo añadir si tiene los datos básicos
                                if (productData && typeof productData === 'object') {
                                    // Añadir información de ubicación y ID único
                                    allProducts.push({
                                        proid: proid,
                                        departamento: departamento,
                                        ciudad: ciudad,
                                        ...productData
                                    });
                                }
                            });
                        }
                    });
                }
            });
            
            // Aplicar filtros actuales
            applyFilters();
        } else {
            // No hay productos
            showNoProductsMessage();
        }
    }, (error) => {
        console.error('Error al cargar productos:', error);
        showErrorMessage('Error al cargar los productos');
    });
}

// Mostrar mensaje de carga
function showLoadingMessage() {
    productsTableBody.innerHTML = `
        <tr>
            <td colspan="8" class="product-loading-msg">
                <i class="fas fa-spinner fa-spin"></i> Cargando productos...
            </td>
        </tr>
    `;
}

// Mostrar mensaje cuando no hay productos
function showNoProductsMessage() {
    productsTableBody.innerHTML = `
        <tr>
            <td colspan="8" class="product-empty-msg">
                No hay productos para mostrar
            </td>
        </tr>
    `;
    productsCount.textContent = '0';
}

// Mostrar mensaje de error
function showErrorMessage(message) {
    productsTableBody.innerHTML = `
        <tr>
            <td colspan="8" class="product-loading-msg" style="color: #dc3545;">
                <i class="fas fa-exclamation-circle"></i> ${message}
            </td>
        </tr>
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

// Aplicar filtros a los productos
function applyFilters() {
    const searchTerm = normalizeText(productSearchInput.value);
    const rubroFilter = productRubroFilter.value;
    const departamentoFilter = productDepartamentoFilter.value;
    const ciudadFilter = productCiudadFilter.value;
    
    filteredProducts = allProducts.filter(product => {
        // Filtro por búsqueda
        const matchesSearch = searchTerm === '' || 
                             normalizeText(product.proid).includes(searchTerm) ||
                             normalizeText(product.nombre).includes(searchTerm);
        
        // Filtro por rubro
        let matchesRubro = rubroFilter === '';
        if (rubroFilter !== '') {
            const productRubro = normalizeText(product.rubro || '');
            matchesRubro = productRubro.includes(normalizeText(rubroFilter)) || 
                          (rubroFilter === 'moda' && productRubro.includes('moda')) ||
                          (rubroFilter === 'ferreteria' && (productRubro.includes('ferreter') || productRubro.includes('herr'))) ||
                          (rubroFilter === 'tecnologia' && (productRubro.includes('tecno') || productRubro.includes('tech')));
        }
        
        // Filtro por departamento
        const matchesDepartamento = departamentoFilter === '' || 
                                  normalizeText(product.departamento) === normalizeText(departamentoFilter);
        
        // Filtro por ciudad
        const matchesCiudad = ciudadFilter === '' || 
                             normalizeText(product.ciudad) === normalizeText(ciudadFilter);
        
        return matchesSearch && matchesRubro && matchesDepartamento && matchesCiudad;
    });
    
    // Actualizar contador
    productsCount.textContent = filteredProducts.length;
    
    // Renderizar productos filtrados
    renderProducts(filteredProducts);
}

// Renderizar productos en la tabla
function renderProducts(products) {
    if (products.length === 0) {
        showNoProductsMessage();
        return;
    }
    
    productsTableBody.innerHTML = '';
    
    products.forEach((product, index) => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${sanitizeText(product.proid)}</td>
            <td>${sanitizeText(product.nombre || 'N/A')}</td>
            <td>${sanitizeText(product.rubro || 'N/A')}</td>
            <td>${product.stock !== undefined && product.stock !== null ? product.stock : 'N/A'}</td>
            <td>${sanitizeText(product.username || 'N/A')}</td>
            <td>${sanitizeText(product.departamento || 'N/A')}</td>
            <td>${sanitizeText(product.ciudad || 'N/A')}</td>
        `;
        
        productsTableBody.appendChild(row);
    });
}

// Sanitizar texto para prevenir XSS
function sanitizeText(text) {
    if (typeof text !== 'string') return 'N/A';
    return text.replace(/[<>"'&]/g, '');
}

// Inicializar la aplicación
function init() {
    // Crear botón de limpiar búsqueda
    createClearSearchButton();
    
    // Cargar filtros de ubicación
    loadLocationFilters();
    
    // Event listeners para filtros
    productSearchInput.addEventListener('input', applyFilters);
    productSearchButton.addEventListener('click', applyFilters);
    productRubroFilter.addEventListener('change', applyFilters);
    productDepartamentoFilter.addEventListener('change', applyFilters);
    productCiudadFilter.addEventListener('change', applyFilters);
    
    productApplyFilters.addEventListener('click', applyFilters);
    
    productClearFilters.addEventListener('click', () => {
        productSearchInput.value = '';
        productRubroFilter.value = '';
        productDepartamentoFilter.value = '';
        productCiudadFilter.value = '';
        
        // Ocultar botón de limpiar búsqueda
        const clearButton = document.querySelector('.product-search-clear');
        if (clearButton) {
            clearButton.style.display = 'none';
        }
        
        applyFilters();
    });
    
    // Cargar productos sin verificar autenticación
    loadAllProducts();
}

// Iniciar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}