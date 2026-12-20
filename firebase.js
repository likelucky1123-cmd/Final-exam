import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAqu46--3G0Z-SqR77x81bAwxLzWuvtG1U",
  authDomain: "sylvia-1123.firebaseapp.com",
  projectId: "sylvia-1123",
  storageBucket: "sylvia-1123.firebasestorage.app",
  messagingSenderId: "866122912888",
  appId: "1:866122912888:web:f9ee6d4cf21b061c7a098d"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
