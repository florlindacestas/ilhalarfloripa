/**
 * Ilha Lar Floripa - Cliente Oficial Firebase (Auth + Cloud Firestore)
 * SDK Modular v10 via CDN oficial gstatic (compatível com GitHub Pages estático).
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
  deleteUser
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDbX9OXI0CdHsB1osjaod_XL11KnXd1KMI",
  authDomain: "ilhalarfloripa.firebaseapp.com",
  projectId: "ilhalarfloripa",
  storageBucket: "ilhalarfloripa.firebasestorage.app",
  messagingSenderId: "136482156090",
  appId: "1:136482156090:web:c36d32b8267652f816cf03"
};

const ADMIN_GOOGLE_EMAIL = "bittencourtab@gmail.com";
const ADMIN_USERNAME_EMAIL = "admin@ilhalarfloripa.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "pt";
const firestore = getFirestore(app);

let authResolved = false;
let currentAuthUser = null;
const authResolvers = [];

onAuthStateChanged(auth, (user) => {
  currentAuthUser = user;
  if (!authResolved) {
    authResolved = true;
    authResolvers.forEach((fn) => fn(user));
    authResolvers.length = 0;
  }
});

function waitForAuthInit() {
  if (authResolved) return Promise.resolve(currentAuthUser);
  return new Promise((resolve) => authResolvers.push(resolve));
}

async function isAdminUser(user) {
  if (!user) return false;
  if (user.uid === "ilhalar_admin_principal") return true;
  if (user.emailVerified && user.email && user.email.toLowerCase() === ADMIN_GOOGLE_EMAIL) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(firestore, "admins", user.uid));
    return adminDoc.exists();
  } catch (err) {
    return false;
  }
}

// Validação matemática oficial de CPF (11 dígitos)
function validarCPF(cpfRaw) {
  const cpf = String(cpfRaw || "").replace(/\D/g, "");
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(cpf.charAt(i), 10) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(9), 10)) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(cpf.charAt(i), 10) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(cpf.charAt(10), 10);
}

function formatarCPF(cpfRaw) {
  const v = String(cpfRaw || "").replace(/\D/g, "").substring(0, 11);
  if (v.length > 9) return `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6, 9)}-${v.slice(9)}`;
  if (v.length > 6) return `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6)}`;
  if (v.length > 3) return `${v.slice(0, 3)}.${v.slice(3)}`;
  return v;
}

window.ilhalarFirebase = {
  app,
  auth,
  firestore,
  ADMIN_GOOGLE_EMAIL,
  ADMIN_USERNAME_EMAIL,
  waitForAuthInit,
  isAdminUser,
  validarCPF,
  formatarCPF,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
  deleteUser,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where
};
