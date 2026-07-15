// Configuração do Firebase - CoachApp
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD9W23utpvpC8vAEOMbl7HolVogaI-v9t4",
  authDomain: "coachapp-462be.firebaseapp.com",
  projectId: "coachapp-462be",
  storageBucket: "coachapp-462be.firebasestorage.app",
  messagingSenderId: "701073053953",
  appId: "1:701073053953:web:efe3a611744bee063ce300"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
