import React, { useState, useEffect } from "react";
import { View, StyleSheet, SafeAreaView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { authService } from "@/src/services/authService";
import { userService } from "@/src/services/userService";
import { CreateBetScreen } from "@/src/screens/Home/CreateBetScreen";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { User } from "@/src/types/models";

export default function CreateScreen() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const firebaseUser = authService.getCurrentUser();
        if (firebaseUser) {
          const user = await userService.getUserById(firebaseUser.uid);
          if (user) setCurrentUser(user);
        }
      } catch {
        Alert.alert("Error", "Failed to load user");
      } finally {
        setLoading(false);
      }
    };

    loadCurrentUser();
  }, []);

  if (loading) return <LoadingSpinner />;

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <View />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <CreateBetScreen
        currentUser={currentUser}
        onBetCreated={() => {
          Alert.alert("Success", "Bet created! Check Active Bets tab.");
          router.navigate("/(tabs)");
        }}
        onCancel={() => {
          router.navigate("/(tabs)");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
});
