import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { authService } from "@/src/services/authService";
import { userService } from "@/src/services/userService";
import { friendService } from "@/src/services/friendService";
import { ledgerService } from "@/src/services/ledgerService";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { User, Tally } from "@/src/types/models";

interface FriendTally {
  friend: User;
  tallies: Tally[];
}

export default function FriendsScreen() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [friendTallies, setFriendTallies] = useState<FriendTally[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState("");
  const [addingFriend, setAddingFriend] = useState(false);

  const loadFriendsWithTallies = async (userId: string) => {
    try {
      setLoading(true);
      const friendIds = await friendService.getFriendIds(userId);
      const result: FriendTally[] = [];

      for (const friendId of friendIds) {
        const friend = await userService.getUserById(friendId);
        if (friend) {
          const ledgerEntries =
            await ledgerService.getLedgerEntriesBetweenUsers(userId, friendId);
          const tallies = await ledgerService.computeTallies(
            userId,
            ledgerEntries
          );
          result.push({ friend, tallies });
        }
      }

      setFriendTallies(
        result.sort((a, b) =>
          a.friend.displayName.localeCompare(b.friend.displayName)
        )
      );
    } catch {
      Alert.alert("Error", "Failed to load friends");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const firebaseUser = authService.getCurrentUser();
        if (firebaseUser) {
          const user = await userService.getUserById(firebaseUser.uid);
          if (user) {
            setCurrentUser(user);
            await loadFriendsWithTallies(firebaseUser.uid);
          }
        }
      } catch {
        Alert.alert("Error", "Failed to load user");
      }
    };

    loadCurrentUser();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (currentUser) {
        loadFriendsWithTallies(currentUser.uid);
      }
    }, [currentUser])
  );

  const handleAddFriend = async () => {
    if (!searchEmail) {
      Alert.alert("Error", "Please enter an email");
      return;
    }

    setAddingFriend(true);
    try {
      const user = await userService.getUserByEmail(searchEmail);
      if (!user) {
        Alert.alert("Error", "User not found");
        return;
      }

      if (user.uid === currentUser?.uid) {
        Alert.alert("Error", "You cannot add yourself");
        return;
      }

      const isFriend = await friendService.isFriend(currentUser!.uid, user.uid);
      if (isFriend) {
        Alert.alert("Error", "Already friends");
        return;
      }

      await friendService.addFriend(currentUser!.uid, searchEmail, user);
      Alert.alert("Success", "Friend added!");
      setSearchEmail("");
      await loadFriendsWithTallies(currentUser!.uid);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to add friend");
    } finally {
      setAddingFriend(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Friends & Tallies</Text>
      </View>

      <View style={styles.addFriendSection}>
        <TextInput
          style={styles.input}
          placeholder="Friend's email"
          placeholderTextColor="#999"
          value={searchEmail}
          onChangeText={setSearchEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddFriend}
          disabled={addingFriend}
        >
          <Text style={styles.addButtonText}>
            {addingFriend ? "Adding..." : "Add Friend"}
          </Text>
        </TouchableOpacity>
      </View>

      {friendTallies.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No friends yet</Text>
          <Text style={styles.emptySubtext}>Add a friend to get started</Text>
        </View>
      ) : (
        <FlatList
          data={friendTallies}
          keyExtractor={(item) => item.friend.uid}
          renderItem={({ item }) => (
            <View style={styles.friendCard}>
              <Text style={styles.friendName}>{item.friend.displayName}</Text>
              <View style={styles.talliesContainer}>
                {item.tallies.length === 0 ? (
                  <Text style={styles.noTallyText}>All settled up!</Text>
                ) : (
                  item.tallies.map((tally, idx) => (
                    <Text key={idx} style={styles.tallyText}>
                      {tally.amount > 0
                        ? `They owe you ${tally.amount} ${tally.unit}`
                        : `You owe them ${Math.abs(tally.amount)} ${
                            tally.unit
                          }`}
                    </Text>
                  ))
                )}
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  header: {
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
  addFriendSection: {
    padding: 16,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E5EA",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#000",
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  addButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  listContent: {
    padding: 16,
  },
  friendCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  friendName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  talliesContainer: {
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
    paddingTop: 8,
  },
  tallyText: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  noTallyText: {
    fontSize: 14,
    color: "#34C759",
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
  },
});
