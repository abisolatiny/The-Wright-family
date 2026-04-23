import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB3LwNwID8pPLqJhW20dWaNdpJojNIIHig",
  authDomain: "wright-family-home.firebaseapp.com",
  projectId: "wright-family-home",
  storageBucket: "wright-family-home.firebasestorage.app",
  messagingSenderId: "502095273383",
  appId: "1:502095273383:web:0f3dbdeac9e82f99edaa82"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
