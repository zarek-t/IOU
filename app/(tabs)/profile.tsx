import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { auth, db } from "@/src/services/firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { User, Bet } from "@/src/types/models";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

interface FriendStats {
  friendId: string;
  friendName: string;
  balance: number; // positive = owed by friend, negative = owe friend
}

interface Stats {
  totalWins: number;
  totalLosses: number;
  totalVoids: number;
  totalAmount: number;
  friendStats: FriendStats[];
}

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const userAuth = auth.currentUser;
      if (!userAuth) {
        setLoading(false);
        return;
      }

      // Get user document
      const userDocRef = doc(db, "users", userAuth.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        setCurrentUser(userDocSnap.data() as User);
      }

      // Get all bets involving this user
      const betsQuery = query(
        collection(db, "bets"),
        where("status", "in", ["resolved", "disputed"]),
      );
      const betsSnap = await getDocs(betsQuery);

      const friendStatsMap = new Map<string, FriendStats>();
      let totalWins = 0;
      let totalLosses = 0;
      let totalVoids = 0;
      let totalAmount = 0;

      betsSnap.docs.forEach((doc) => {
        const bet = doc.data() as Bet;

        // Only count resolved bets with a proposed outcome
        if (!bet.proposedOutcome) return;

        const betResult = bet.proposedOutcome.result;

        if (bet.creatorId === userAuth.uid) {
          // This user is the creator
          if (betResult === "creator_wins") {
            totalWins++;
            totalAmount += bet.stakeAmount;
          } else if (betResult === "opponent_wins") {
            totalLosses++;
            totalAmount -= bet.stakeAmount;
          } else if (betResult === "void") {
            totalVoids++;
          }

          // Track per-friend balance
          const friendId = bet.opponentId;
          if (!friendStatsMap.has(friendId)) {
            friendStatsMap.set(friendId, {
              friendId,
              friendName: "Loading...",
              balance: 0,
            });
          }

          const friendStats = friendStatsMap.get(friendId)!;
          if (betResult === "creator_wins") {
            friendStats.balance += bet.stakeAmount;
          } else if (betResult === "opponent_wins") {
            friendStats.balance -= bet.stakeAmount;
          }
        } else if (bet.opponentId === userAuth.uid) {
          // This user is the opponent
          if (betResult === "opponent_wins") {
            totalWins++;
            totalAmount += bet.stakeAmount;
          } else if (betResult === "creator_wins") {
            totalLosses++;
            totalAmount -= bet.stakeAmount;
          } else if (betResult === "void") {
            totalVoids++;
          }

          // Track per-friend balance
          const friendId = bet.creatorId;
          if (!friendStatsMap.has(friendId)) {
            friendStatsMap.set(friendId, {
              friendId,
              friendName: "Loading...",
              balance: 0,
            });
          }

          const friendStats = friendStatsMap.get(friendId)!;
          if (betResult === "opponent_wins") {
            friendStats.balance += bet.stakeAmount;
          } else if (betResult === "creator_wins") {
            friendStats.balance -= bet.stakeAmount;
          }
        }
      });

      // Load friend names
      for (const friendStats of friendStatsMap.values()) {
        const friendDocRef = doc(db, "users", friendStats.friendId);
        const friendDocSnap = await getDoc(friendDocRef);
        if (friendDocSnap.exists()) {
          friendStats.friendName =
            friendDocSnap.data().displayName || "Unknown";
        }
      }

      setStats({
        totalWins,
        totalLosses,
        totalVoids,
        totalAmount,
        friendStats: Array.from(friendStatsMap.values()),
      });
    } catch (error) {
      console.error("Error loading profile data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* User Info Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Profile
        </Text>
        {currentUser ? (
          <View style={styles.userInfo}>
            <Text style={[styles.label, { color: colors.text }]}>
              Name: {currentUser.displayName}
            </Text>
            <Text style={[styles.label, { color: colors.text }]}>
              Email: {currentUser.email}
            </Text>
          </View>
        ) : (
          <Text style={[styles.label, { color: colors.text }]}>
            Not logged in
          </Text>
        )}
      </View>

      {/* All-Time Stats Section */}
      {stats && (
        <>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              All-Time Stats
            </Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={[styles.statNumber, { color: "#34C759" }]}>
                  {stats.totalWins}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text }]}>
                  Wins
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNumber, { color: "#FF3B30" }]}>
                  {stats.totalLosses}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text }]}>
                  Losses
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNumber, { color: "#8E8E93" }]}>
                  {stats.totalVoids}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text }]}>
                  Voids
                </Text>
              </View>
              <View style={styles.statCard}>
                <Text
                  style={[
                    styles.statNumber,
                    {
                      color: stats.totalAmount >= 0 ? "#34C759" : "#FF3B30",
                    },
                  ]}
                >
                  ${stats.totalAmount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.text }]}>
                  Net
                </Text>
              </View>
            </View>
          </View>

          {/* Friend Ledger Section */}
          {stats.friendStats.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Friend Ledger
              </Text>
              {stats.friendStats.map((friend) => (
                <View
                  key={friend.friendId}
                  style={[
                    styles.ledgerEntry,
                    { borderBottomColor: colors.tabIconDefault },
                  ]}
                >
                  <Text style={[styles.friendName, { color: colors.text }]}>
                    {friend.friendName}
                  </Text>
                  <Text
                    style={[
                      styles.ledgerAmount,
                      {
                        color: friend.balance >= 0 ? "#34C759" : "#FF3B30",
                      },
                    ]}
                  >
                    {friend.balance >= 0 ? "+" : ""}${friend.balance}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  userInfo: {
    gap: 8,
  },
  label: {
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statCard: {
    flex: 1,
    minWidth: "48%",
    padding: 12,
    backgroundColor: "#F2F2F7",
    borderRadius: 8,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  ledgerEntry: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  friendName: {
    fontSize: 14,
    fontWeight: "500",
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: "600",
  },
});
