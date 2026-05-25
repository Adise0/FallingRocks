import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyALGIl0oI1tynxBJ5GPYsitGwTlSE0ojW8",
  authDomain: "fallingrocks-88a27.firebaseapp.com",
  projectId: "fallingrocks-88a27",
  storageBucket: "fallingrocks-88a27.firebasestorage.app",
  messagingSenderId: "332570800253",
  appId: "1:332570800253:web:a717700fdfcb5350d48114",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

const auth = getAuth(app);
signInAnonymously(auth).catch(console.error);
