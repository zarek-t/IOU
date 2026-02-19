import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import {
  firebaseConfig,
  validateFirebaseConfig,
} from "@/src/config/firebaseConfig";

// Validate Firebase config on app startup
validateFirebaseConfig();

const app = initializeApp(firebaseConfig);

// Initialize Auth for React Native
// Using getAuth which works better with React Native persistence
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

export default app;
