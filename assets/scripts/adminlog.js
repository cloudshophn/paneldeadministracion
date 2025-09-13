import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-auth.js";
import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/9.6.10/firebase-database.js";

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
const db = getDatabase(app);

// Variables para control de intentos
let loginAttempts = 4;
let isBlocked = false;
const blockDuration = 5 * 60 * 1000; // 5 minutos en milisegundos

// Elementos del DOM
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMessage = document.getElementById('errorMessage');
const attemptsCounter = document.getElementById('attemptsCounter');
const togglePassword = document.getElementById('togglePassword');

// Función para mostrar errores
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.style.display = 'block';
}

// Función para actualizar el contador de intentos
function updateAttemptsCounter() {
  attemptsCounter.textContent = `Intentos restantes: ${loginAttempts}`;
}

// Función para bloquear el formulario
function blockForm() {
  isBlocked = true;
  loginForm.querySelector('button').disabled = true;
  showError('Demasiados intentos fallidos. Intenta de nuevo en 5 minutos.');
  setTimeout(() => {
    isBlocked = false;
    loginAttempts = 4;
    updateAttemptsCounter();
    loginForm.querySelector('button').disabled = false;
    errorMessage.style.display = 'none';
  }, blockDuration);
}

// Función para obtener el dominio permitido desde Firebase
async function getAllowedDomain() {
  try {
    const domainRef = ref(db, 'onlyforadmins');
    const snapshot = await get(domainRef);
    if (snapshot.exists()) {
      return snapshot.val();
    } else {
      console.error('Nodo onlyforadmins no encontrado');
      return null;
    }
  } catch (error) {
    console.error('Error al obtener el dominio:', error);
    return null;
  }
}

// Función para validar el dominio del correo
function isValidDomain(email, allowedDomain) {
  if (!allowedDomain) return false;
  return email.toLowerCase().endsWith(allowedDomain.toLowerCase());
}

// Función para alternar visibilidad de la contraseña
function togglePasswordVisibility() {
  if (passwordInput.type === 'password') {
    passwordInput.type = 'text';
    togglePassword.classList.remove('fa-eye-slash');
    togglePassword.classList.add('fa-eye');
  } else {
    passwordInput.type = 'password';
    togglePassword.classList.remove('fa-eye');
    togglePassword.classList.add('fa-eye-slash');
  }
}

// Asignar evento al ícono de mostrar/ocultar contraseña
togglePassword.addEventListener('click', togglePasswordVisibility);

// Manejar el envío del formulario
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (isBlocked) {
    showError('Formulario bloqueado. Espera antes de intentar de nuevo.');
    return;
  }

  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  // Validar formato básico del correo
  if (!email || !email.includes('@') || !password) {
    loginAttempts--;
    updateAttemptsCounter();
    showError('Credenciales incorrectas.');
    if (loginAttempts <= 0) blockForm();
    return;
  }

  // Obtener dominio permitido
  const allowedDomain = await getAllowedDomain();
  if (!allowedDomain) {
    showError('Error del sistema. Contacta al administrador.');
    return;
  }

  // Validar dominio del correo
  if (!isValidDomain(email, allowedDomain)) {
    loginAttempts--;
    updateAttemptsCounter();
    showError('Credenciales incorrectas.');
    if (loginAttempts <= 0) blockForm();
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // Redirigir al panel de control
    window.location.href = 'paneldecontrol.html';
  } catch (error) {
    loginAttempts--;
    updateAttemptsCounter();
    showError('Credenciales incorrectas.');

    if (loginAttempts <= 0) {
      blockForm();
      return;
    }

    if (error.code === 'auth/too-many-requests') {
      showError('Demasiados intentos. Intenta de nuevo más tarde.');
      blockForm();
    }
  }
});