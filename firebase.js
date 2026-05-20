// ═══════════════════════════════════════════════════════════
//  WatchWise — Firebase Auth + Firestore
//  Step 1: Go to console.firebase.google.com
//  Step 2: New Project → Add Web App → Copy config below
//  Step 3: Enable Email/Password + Google in Auth tab
//  Step 4: Create Firestore Database (test mode)
// ═══════════════════════════════════════════════════════════

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  signOut
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

// ── FIREBASE CONFIG ──────────────────────────────────────────
const firebaseConfig = {
  apiKey           : "AIzaSyATd4CH5xnLcAvodbJ6CX9A4HTnj-wTNio",
  authDomain       : "watchwise-9794a.firebaseapp.com",
  projectId        : "watchwise-9794a",
  storageBucket    : "watchwise-9794a.firebasestorage.app",
  messagingSenderId: "871150958889",
  appId            : "1:871150958889:web:c7c91d9f08019da4089f38",
  measurementId    : "G-JBZKDN4L12",
};
// ────────────────────────────────────────────────────────────

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);
const gProvider = new GoogleAuthProvider();

// ── USER DATA STRUCTURE IN FIRESTORE ─────────────────────────
// Collection: "users"
// Document ID: user.uid
// Fields:
//   name        : string
//   email       : string
//   pts         : number
//   streak      : number
//   watched     : array of movie IDs
//   watchlist   : array of movie IDs
//   badges      : array of badge IDs
//   activity    : array of {text, pts, time}
//   createdAt   : timestamp
//   lastActive  : timestamp

// ── GET USER DOC ─────────────────────────────────────────────
async function getUserData(uid) {
  const ref  = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

// ── CREATE NEW USER DOC ──────────────────────────────────────
async function createUserDoc(user, name) {
  const ref = doc(db, "users", user.uid);
  await setDoc(ref, {
    name       : name || user.displayName || "Movie Fan",
    email      : user.email,
    pts        : 0,
    streak     : 0,
    watched    : [],
    watchlist  : [],
    badges     : [],
    activity   : [],
    createdAt  : serverTimestamp(),
    lastActive : serverTimestamp(),
  });
}

// ── SYNC FIRESTORE → localStorage ───────────────────────────
async function syncToLocal(uid) {
  const data = await getUserData(uid);
  if (!data) return;
  localStorage.setItem("cp_pts",       data.pts       || 0);
  localStorage.setItem("cp_streak",    data.streak    || 0);
  localStorage.setItem("cp_watched",   JSON.stringify(data.watched   || []));
  localStorage.setItem("cp_watchlist", JSON.stringify(data.watchlist || []));
  localStorage.setItem("cp_badges",    JSON.stringify(data.badges    || []));
  localStorage.setItem("cp_activity",  JSON.stringify(data.activity  || []));
  localStorage.setItem("cp_user",      data.name      || "User");
  localStorage.setItem("cp_uid",       uid);
}

// ── SYNC localStorage → FIRESTORE ───────────────────────────
async function syncToCloud(uid) {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, {
    pts        : parseInt(localStorage.getItem("cp_pts")      || 0),
    streak     : parseInt(localStorage.getItem("cp_streak")   || 0),
    watched    : JSON.parse(localStorage.getItem("cp_watched")   || "[]"),
    watchlist  : JSON.parse(localStorage.getItem("cp_watchlist") || "[]"),
    badges     : JSON.parse(localStorage.getItem("cp_badges")    || "[]"),
    activity   : JSON.parse(localStorage.getItem("cp_activity")  || "[]"),
    lastActive : serverTimestamp(),
  });
}

// ── MARK WATCHED — write directly to Firestore ──────────────
async function markWatchedCloud(uid, movieId, movieTitle) {
  const ref = doc(db, "users", uid);
  const activity = {
    text : `Watched "${movieTitle}"`,
    pts  : 10,
    time : new Date().toLocaleTimeString("en-US", {hour:"2-digit",minute:"2-digit"})
  };
  await updateDoc(ref, {
    watched    : arrayUnion(movieId),
    pts        : increment(10),
    streak     : increment(1),
    activity   : arrayUnion(activity),
    lastActive : serverTimestamp(),
  });
}

// ── TOGGLE WATCHLIST — write directly to Firestore ──────────
async function toggleWatchlistCloud(uid, movieId, add) {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, {
    watchlist  : add ? arrayUnion(movieId) : arrayRemove(movieId),
    lastActive : serverTimestamp(),
  });
}

// ── AUTH STATE LISTENER ──────────────────────────────────────
// Call this on every page (except index.html)
// Redirects to login if not signed in
function requireAuth(callback) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      location.href = "index.html";
      return;
    }
    // Sync cloud data to localStorage on every page load
    await syncToLocal(user.uid);
    if (window.WW) window.WW.syncNav();
    if (callback) callback(user);
  });
}

// ── SIGN OUT ─────────────────────────────────────────────────
async function logout() {
  await syncToCloud(auth.currentUser?.uid);
  await signOut(auth);
  localStorage.clear();
  location.href = "index.html";
}

// ── EXPORT to window so all pages can use ───────────────────
window.FB = {
  auth,
  db,
  gProvider,
  getUserData,
  createUserDoc,
  syncToLocal,
  syncToCloud,
  markWatchedCloud,
  toggleWatchlistCloud,
  requireAuth,
  logout,
  signInWithEmailAndPassword : (email, pass) => signInWithEmailAndPassword(auth, email, pass),
  createUser : (email, pass) => createUserWithEmailAndPassword(auth, email, pass),
  googleSignIn : () => signInWithPopup(auth, gProvider),
  updateProfile : (user, data) => updateProfile(user, data),
};
