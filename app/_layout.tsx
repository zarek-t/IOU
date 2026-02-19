import { useEffect, useState } from "react";
import { ActivityIndicator, View, Text } from "react-native";
import { Stack } from "expo-router";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "@/src/services/firebase";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let timeout: NodeJS.Timeout;

    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (authUser) => {
          if (isMounted) {
            setUser(authUser);
            setLoading(false);
          }
        },
        (error) => {
          if (isMounted) {
            setError(error.message);
            setLoading(false);
          }
        },
      );

      // Set a timeout in case auth never responds
      timeout = setTimeout(() => {
        if (isMounted && loading) {
          setLoading(false);
          setUser(null);
        }
      }, 3000);

      return () => {
        isMounted = false;
        unsubscribe();
        clearTimeout(timeout);
      };
    } catch (err: any) {
      if (isMounted) {
        setError(err.message);
        setLoading(false);
      }
    }
  }, []);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F8F8F8",
        }}
      >
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ marginTop: 16, color: "#666" }}>Initializing...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F8F8F8",
          paddingHorizontal: 20,
        }}
      >
        <Text style={{ color: "#FF3B30", fontSize: 16, textAlign: "center" }}>
          {error}
        </Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen
          name="auth"
          options={{
            headerShown: false,
            animationEnabled: false,
          }}
        />
      ) : (
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            animationEnabled: false,
          }}
        />
      )}
    </Stack>
  );
}
