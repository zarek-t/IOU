import { initializeApp } from "firebase/app";
import { 
  initializeAuth, 
  getReactNativePersistence,
  connectAuthEmulator
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyBmt9vQkQxrMM5J_kSjpvFCCNBZw-2pMXs",
  authDomain: "ioudb-122fe.firebaseapp.com",
  projectId: "ioudb-122fe",
  storageBucket: "ioudb-122fe.firebasestorage.app",
  messagingSenderId: "318001821153",
  appId: "1:318001821153:web:bd30c21e78509fdf8e4ea0",
};

const app = initializeApp(firebaseConfig);

// Initialize Auth with persistence for React Native
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// Initialize Firestore
export const db = getFirestore(app);

export default app;
