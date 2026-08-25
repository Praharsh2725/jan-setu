import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC2QQJ4cRDZQdqF6nfRaqA_fyixg1AcepI",
  authDomain: "jan-setu-a5074.firebaseapp.com",
  projectId: "jan-setu-a5074",
  storageBucket: "jan-setu-a5074.firebasestorage.app",
  messagingSenderId: "291454516146",
  appId: "1:291454516146:web:17f66553c1718e7df502ab",
  measurementId: "G-XSC9M9DTGB"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);