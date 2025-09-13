document.addEventListener('DOMContentLoaded', () => {
  // Seleccionar elementos del DOM
  const menuItems = document.querySelectorAll('.menu-item');
  const contentSections = document.querySelectorAll('.content-section');
  const menuToggle = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  const mainContent = document.querySelector('.main-content');
  const tabButtons = document.querySelectorAll('#ordersContent .tab-button');
  const tabContents = document.querySelectorAll('#ordersContent .tab-content');

  // Manejar clic en el botón de hamburguesa
  menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('active');
    mainContent.classList.toggle('sidebar-active');
  });

  // Función para cambiar de sección
  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      // Actualizar ítems del menú
      menuItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');

      // Actualizar secciones
      contentSections.forEach(section => {
        section.classList.remove('active');
        section.classList.add('hidden');
      });

      const sectionId = item.id + 'Content';
      const activeSection = document.getElementById(sectionId);
      if (activeSection) {
        activeSection.classList.add('active');
        activeSection.classList.remove('hidden');
      }

      // Si es la sección de órdenes, inicializar pestañas
      if (item.id === 'orders') {
        // Activar pestaña "Órdenes Pendientes" por defecto
        tabButtons.forEach(button => button.classList.remove('active'));
        tabContents.forEach(content => {
          content.classList.remove('active');
          content.classList.add('hidden');
        });

        const defaultTabButton = document.querySelector('.tab-button[data-tab="pendingOrders"]');
        const defaultTabContent = document.getElementById('pendingOrders');
        if (defaultTabButton) defaultTabButton.classList.add('active');
        if (defaultTabContent) {
          defaultTabContent.classList.add('active');
          defaultTabContent.classList.remove('hidden');
        }
      }

      // Cerrar sidebar en móvil
      if (window.innerWidth < 992) {
        sidebar.classList.remove('active');
        mainContent.classList.remove('sidebar-active');
      }
    });
  });

  // Manejar clic en las pestañas
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabId = button.getAttribute('data-tab');

      // Actualizar botones de pestañas
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      // Actualizar contenidos de pestañas
      tabContents.forEach(content => {
        content.classList.remove('active');
        content.classList.add('hidden');
      });

      const activeTabContent = document.getElementById(tabId);
      if (activeTabContent) {
        activeTabContent.classList.add('active');
        activeTabContent.classList.remove('hidden');
      }
    });
  });

  // Inicializar con la primera sección activa
  if (menuItems.length > 0) {
    menuItems[0].click();
  }
});