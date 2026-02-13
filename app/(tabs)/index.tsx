import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { authService } from "@/src/services/authService";
import { userService } from "@/src/services/userService";
import { BetListScreen } from "@/src/screens/Home/BetListScreen";
import { BetDetailScreen } from "@/src/screens/Home/BetDetailScreen";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { Bet, User } from "@/src/types/models";

export default function HomeScreen() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedBet, setSelectedBet] = useState<Bet | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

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

  useFocusEffect(
    React.useCallback(() => {
      setSelectedBet(null);
      setRefreshKey((prev) => prev + 1);
    }, [])
  );

  const handleLogout = async () => {
    try {
      await authService.logout();
      // Use replace to clear the navigation stack
      router.replace("/auth");
    } catch {
      Alert.alert("Error", "Failed to logout");
    }
  };

  if (loading) return <LoadingSpinner />;

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>User not found</Text>
      </SafeAreaView>
    );
  }

  if (selectedBet) {
    return (
      <BetDetailScreen
        bet={selectedBet}
        currentUser={currentUser}
        onBack={() => setSelectedBet(null)}
        onBetUpdated={() => {
          setSelectedBet(null);
          setRefreshKey((prev) => prev + 1);
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Active Bets</Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      <BetListScreen
        key={refreshKey}
        currentUser={currentUser}
        onSelectBet={setSelectedBet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#FF3B30",
    borderRadius: 6,
  },
  logoutText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
