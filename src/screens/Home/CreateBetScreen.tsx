import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { betService } from "@/src/services/betService";
import { friendService } from "@/src/services/friendService";
import { userService } from "@/src/services/userService";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { User } from "@/src/types/models";

interface CreateBetScreenProps {
  currentUser: User;
  onBetCreated: () => void;
  onCancel: () => void;
}

export const CreateBetScreen: React.FC<CreateBetScreenProps> = ({
  currentUser,
  onBetCreated,
  onCancel,
}) => {
  const [step, setStep] = useState<"selectFriend" | "betDetails">(
    "selectFriend"
  );
  const [friends, setFriends] = useState<User[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchEmail, setSearchEmail] = useState("");

  // Bet details
  const [statement, setStatement] = useState("");
  const [stakeAmount, setStakeAmount] = useState("");
  const [stakeUnit, setStakeUnit] = useState("USD");
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    loadFriends();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadFriends = async () => {
    try {
      setLoading(true);
      const friendIds = await friendService.getFriendIds(currentUser.uid);
      const friendUsers: User[] = [];
      for (const id of friendIds) {
        const user = await userService.getUserById(id);
        if (user) friendUsers.push(user);
      }
      setFriends(friendUsers);
    } catch (error) {
      Alert.alert("Error", "Failed to load friends");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async () => {
    if (!searchEmail) {
      Alert.alert("Error", "Please enter an email");
      return;
    }

    setLoading(true);
    try {
      const user = await userService.getUserByEmail(searchEmail);
      if (!user) {
        Alert.alert("Error", "User not found");
        return;
      }

      if (user.uid === currentUser.uid) {
        Alert.alert("Error", "You cannot add yourself as a friend");
        return;
      }

      const isFriend = await friendService.isFriend(currentUser.uid, user.uid);
      if (isFriend) {
        Alert.alert("Error", "Already friends with this user");
        return;
      }

      await friendService.addFriend(currentUser.uid, searchEmail, user);
      Alert.alert("Success", "Friend added!");
      setSearchEmail("");
      await loadFriends();
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to add friend");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFriend = (friend: User) => {
    setSelectedFriend(friend);
    setStep("betDetails");
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDeadline(selectedDate);
    }
  };

  const handleCreateBet = async () => {
    if (!statement || !stakeAmount || !selectedFriend) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      await betService.createBet(
        currentUser.uid,
        selectedFriend.uid,
        statement,
        parseFloat(stakeAmount),
        stakeUnit,
        deadline?.getTime()
      );

      Alert.alert("Success", "Bet created!");
      onBetCreated();
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to create bet");
    } finally {
      setLoading(false);
    }
  };

  if (loading && step === "selectFriend") return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        {step === "selectFriend" ? (
          <ScrollView style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>Create a Bet</Text>
              <Text style={styles.subtitle}>
                Select a friend or add a new one
              </Text>
            </View>

            {/* Add Friend Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add New Friend</Text>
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
                style={styles.button}
                onPress={handleAddFriend}
                disabled={loading}
              >
                <Text style={styles.buttonText}>Add Friend</Text>
              </TouchableOpacity>
            </View>

            {/* Friends List */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Friends</Text>
              {friends.length === 0 ? (
                <Text style={styles.emptyText}>
                  No friends yet. Add one above!
                </Text>
              ) : (
                friends.map((friend) => (
                  <Pressable
                    key={friend.uid}
                    style={styles.friendCard}
                    onPress={() => handleSelectFriend(friend)}
                  >
                    <View>
                      <Text style={styles.friendName}>
                        {friend.displayName}
                      </Text>
                      <Text style={styles.friendEmail}>{friend.email}</Text>
                    </View>
                    <Text style={styles.selectButton}>→</Text>
                  </Pressable>
                ))
              )}
            </View>

            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onCancel}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <ScrollView style={styles.content}>
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => {
                  setStep("selectFriend");
                  setStatement("");
                  setStakeAmount("");
                  setStakeUnit("USD");
                  setDeadline(null);
                }}
              >
                <Text style={styles.backLink}>← Back</Text>
              </TouchableOpacity>
              <Text style={styles.title}>
                Bet with {selectedFriend?.displayName}
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Bet Statement *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="What's the bet? (e.g., 'You won't go to the gym 3x this week')"
                placeholderTextColor="#999"
                value={statement}
                onChangeText={setStatement}
                multiline
                numberOfLines={4}
              />

              <Text style={styles.label}>Stake Amount *</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                placeholderTextColor="#999"
                value={stakeAmount}
                onChangeText={setStakeAmount}
                keyboardType="decimal-pad"
              />

              <Text style={styles.label}>Stake Unit *</Text>
              <TextInput
                style={styles.input}
                placeholder="USD, pushups, coffee, etc."
                placeholderTextColor="#999"
                value={stakeUnit}
                onChangeText={setStakeUnit}
              />

              <Text style={styles.label}>Deadline (Optional)</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateButtonText}>
                  {deadline
                    ? deadline.toLocaleDateString()
                    : "Select a deadline"}
                </Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={deadline || new Date()}
                  mode="date"
                  display="default"
                  onChange={handleDateChange}
                  minimumDate={new Date()}
                />
              )}
            </View>

            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={[styles.button, styles.submitButton]}
                onPress={handleCreateBet}
                disabled={loading}
              >
                <Text style={styles.buttonText}>Create Bet</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={onCancel}
                disabled={loading}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  backLink: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
  },
  section: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 8,
    marginTop: 12,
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
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  dateButton: {
    borderWidth: 1,
    borderColor: "#E5E5EA",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  dateButtonText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  friendCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#F8F8F8",
    borderRadius: 8,
    marginBottom: 8,
  },
  friendName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 2,
  },
  friendEmail: {
    fontSize: 13,
    color: "#999",
  },
  selectButton: {
    fontSize: 20,
    color: "#007AFF",
  },
  emptyText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
    paddingVertical: 20,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 8,
  },
  submitButton: {
    backgroundColor: "#34C759",
  },
  cancelButton: {
    backgroundColor: "#999",
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  actionsContainer: {
    marginBottom: 20,
  },
});
