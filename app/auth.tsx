import { useEffect } from "react";
import { useRouter } from "expo-router";
import { auth } from "@/src/services/firebase";
import { AuthStack } from "@/src/screens/AuthStack";

export default function AuthScreen() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    if (auth.currentUser) {
      router.replace("/(tabs)");
    }
  }, []);

  return (
    <AuthStack
      onSuccess={() => {
        // Navigate to tabs after successful login
        router.replace("/(tabs)");
      }}
    />
  );
}
