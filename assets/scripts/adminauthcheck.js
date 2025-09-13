import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";
import { getDatabase, ref, get, set, child } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-database.js";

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
const auth = getAuth(app);
const database = getDatabase(app);

// Variables globales
let currentUser = null;
let createButtonCooldown = false;
let modalVisible = false;

// Detectar pérdida de conexión
window.addEventListener('offline', () => {
  if (currentUser) {
    signOut(auth).then(() => {
      sessionStorage.removeItem('uidNotified');
      window.location.href = 'login.html';
    }).catch((error) => {
      console.error('Error al cerrar sesión por conexión perdida:', error);
      window.location.href = 'login.html';
    });
  } else {
    window.location.href = 'login.html';
  }
});

// Verifica el estado de autenticación
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;

    // Muestra correo por defecto en el dropdown
    document.getElementById('userEmail').textContent = 'Cargando...';
    document.getElementById('userEmailDropdown').textContent = user.email;

    // Captura y muestra UID
    const userUID = user.uid;
    console.log('UID del usuario:', userUID);

    // Notificación de UID capturado (solo una vez por sesión)
    if (!sessionStorage.getItem('uidNotified')) {
      alert(`✅ UID capturado exitosamente`);
      sessionStorage.setItem('uidNotified', 'true');
    }

    // Verificar si tiene cuenta de administrador
    checkAdminAccount(userUID);
    updateGreeting();
  } else {
    window.location.href = 'login.html';
  }
});

// Saludo según hora
function updateGreeting() {
  const hour = new Date().getHours();
  let greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

  // Obtener el nombre a mostrar (username o email por defecto)
  const displayName = document.querySelector('.profile-trigger #userEmail')?.textContent || currentUser?.email?.split('@')[0] || '';
  const nameToShow = displayName.startsWith('//') ? displayName.slice(2) : displayName;

  document.getElementById('greeting').textContent = `${greeting}, ${nameToShow}`;
}

// Logout
document.getElementById('logoutBtn')?.addEventListener('click', () => {
  if (confirm('¿Estás seguro de cerrar sesión?')) {
    signOut(auth).then(() => {
      sessionStorage.removeItem('uidNotified');
      window.location.href = 'login.html';
    }).catch((error) => {
      console.error('Error al cerrar sesión:', error);
      alert('Error al cerrar sesión: ' + error.message);
    });
  }
});

// Verificar si el usuario ya tiene cuenta de administrador
async function checkAdminAccount(userUID) {
  try {
    const snapshot = await get(child(ref(database), `cloudshopadmins/${userUID}`));
    
    if (!snapshot.exists()) {
      showAdminModal();
    } else {
      const adminData = snapshot.val();
      updateProfileDisplay(adminData.name);
    }
  } catch (error) {
    console.error("Error verificando cuenta de administrador:", error);
    showAdminModal();
  }
}

// Actualizar la visualización del perfil
function updateProfileDisplay(name) {
  const profileElement = document.querySelector('.profile-trigger');
  if (profileElement) {
    const emailSpan = profileElement.querySelector('#userEmail');
    const emailDropdownSpan = document.querySelector('#userEmailDropdown');
    if (emailSpan) emailSpan.textContent = name;
    if (emailDropdownSpan) emailDropdownSpan.textContent = currentUser.email;
  }
  updateGreeting();
}

// Mostrar modal de creación de administrador
function showAdminModal() {
  // Si ya existe el modal, no crear otro
  if (document.getElementById('adminModal') || modalVisible) return;
  
  modalVisible = true;

  // Crear elementos del modal
  const modalHTML = `
    <div id="adminModal" class="modal-admin">
      <div class="modal-overlay"></div>
      <div class="modal-content-admin">
        <div class="modal-header-admin">
          <h2>Crear Usuario de Administrador</h2>
          <button class="close-admin-modal"><i class="fas fa-times"></i></button>
        </div>
        <div class="admin-register-form">
          <div class="form-row">
            <div class="form-group">
              <label for="adminName"><i class="fas fa-user"></i> Nombre de usuario (6-14 caracteres):</label>
              <input type="text" id="adminName" placeholder="Mín 6, máx 14 caracteres" minlength="6" maxlength="14" required>
              <div id="nameFeedback" class="feedback"></div>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="adminEmail"><i class="fas fa-envelope"></i> Correo:</label>
              <input type="email" id="adminEmail" value="${currentUser.email}" readonly>
            </div>
          </div>
          <div class="form-actions">
            <button id="cancelAdminBtn" class="btn-exit">Salir</button>
            <button id="createAdminBtn" class="btn-save" disabled>Guardar</button>
          </div>
          <div id="admin-error-message" class="error-message" style="display: none;"></div>
        </div>
      </div>
    </div>
  `;

  // Añadir modal al body
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  // Activar el modal con animación
  setTimeout(() => {
    document.getElementById('adminModal').classList.add('show');
  }, 10);

  // Elementos del DOM del modal
  const modal = document.getElementById('adminModal');
  const modalOverlay = document.querySelector('.modal-overlay');
  const nameInput = document.getElementById('adminName');
  const feedbackElement = document.getElementById('nameFeedback');
  const createBtn = document.getElementById('createAdminBtn');
  const cancelBtn = document.getElementById('cancelAdminBtn');

  // Estado de validación
  let isNameValid = false;

  // Actualizar estado del botón Guardar
  function updateCreateButtonState() {
    createBtn.disabled = !isNameValid;
  }

  // Cerrar modal al hacer clic fuera
  modalOverlay.addEventListener('click', () => {
    modal.classList.remove('show');
    setTimeout(() => {
      modal.remove();
      modalVisible = false;
      signOut(auth).then(() => {
        window.location.href = 'login.html';
      });
    }, 300);
  });

  // Validación en tiempo real del nombre
  nameInput.addEventListener('input', async function() {
    const name = this.value.trim();

    // Validaciones básicas
    if (name.length < 6 || name.length > 14) {
      feedbackElement.textContent = 'El nombre debe tener entre 6 y 14 caracteres';
      feedbackElement.className = 'feedback error';
      isNameValid = false;
    } else if (!/^[a-zA-Z\s]+$/.test(name)) {
      feedbackElement.textContent = 'Solo se permiten letras y espacios';
      feedbackElement.className = 'feedback error';
      isNameValid = false;
    } else {
      // Verificar unicidad del nombre
      try {
        const snapshot = await get(child(ref(database), `cloudshopadmins`));
        
        if (snapshot.exists()) {
          const admins = snapshot.val();
          const nameExists = Object.values(admins).some(
            admin => admin.name && 
                     admin.name.toLowerCase() === name.toLowerCase() &&
                     admin.uid !== currentUser.uid
          );
          
          if (nameExists) {
            feedbackElement.textContent = 'Nombre ya existe';
            feedbackElement.className = 'feedback error';
            isNameValid = false;
          } else {
            feedbackElement.textContent = 'Nombre válido';
            feedbackElement.className = 'feedback success';
            isNameValid = true;
          }
        } else {
          feedbackElement.textContent = 'Nombre válido';
          feedbackElement.className = 'feedback success';
          isNameValid = true;
        }
      } catch (error) {
        console.error("Error verificando nombre:", error);
        feedbackElement.textContent = 'Error verificando nombre';
        feedbackElement.className = 'feedback error';
        isNameValid = false;
      }
    }
    updateCreateButtonState();
  });

  // Botón de cancelar
  cancelBtn.addEventListener('click', () => {
    modal.classList.remove('show');
    setTimeout(() => {
      modal.remove();
      modalVisible = false;
      signOut(auth).then(() => {
        window.location.href = 'login.html';
      });
    }, 300);
  });

  // Botón de guardar con cooldown y validación final
  createBtn.addEventListener('click', async () => {
    if (createButtonCooldown) return;

    createButtonCooldown = true;
    createBtn.disabled = true;
    createBtn.textContent = 'Guardando...';

    const name = nameInput.value.trim();

    try {
      // Validación final del nombre durante el cooldown
      const snapshot = await get(child(ref(database), `cloudshopadmins`));
      if (snapshot.exists()) {
        const admins = snapshot.val();
        const nameExists = Object.values(admins).some(
          admin => admin.name && 
                   admin.name.toLowerCase() === name.toLowerCase() &&
                   admin.uid !== currentUser.uid
        );
        if (nameExists) {
          feedbackElement.textContent = 'Fallo al guardar: nombre ya existe';
          feedbackElement.className = 'feedback error';
          alert('Fallo al guardar: nombre ya existe');
          return;
        }
      }

      // Esperar 1 segundo antes de guardar
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Guardar registro en la base de datos
      await set(ref(database, `cloudshopadmins/${currentUser.uid}`), {
        name: name,
        email: currentUser.email,
        uid: currentUser.uid
      });

      updateProfileDisplay(name);

      modal.classList.remove('show');
      setTimeout(() => {
        modal.remove();
        modalVisible = false;
      }, 300);

      alert('✅ Usuario de administrador creado exitosamente');

    } catch (error) {
      console.error("Error creando usuario de administrador:", error);
      alert('Error al crear usuario de administrador: ' + error.message);
    } finally {
      createButtonCooldown = false;
      createBtn.disabled = false;
      createBtn.textContent = 'Guardar';
      updateCreateButtonState();
    }
  });
}