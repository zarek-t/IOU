import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  Alert,
  SafeAreaView,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { betService } from "@/src/services/betService";
import { userService } from "@/src/services/userService";
import { BetCard } from "@/src/components/BetCard";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { Bet, User } from "@/src/types/models";

interface BetListScreenProps {
  currentUser: User;
  onSelectBet: (bet: Bet) => void;
}

interface BetSection {
  title: string;
  data: Bet[];
}

export const BetListScreen: React.FC<BetListScreenProps> = ({
  currentUser,
  onSelectBet,
}) => {
  const [sections, setSections] = useState<BetSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [userMap, setUserMap] = useState<Record<string, User>>({});

  const categorizeBets = (bets: Bet[]): BetSection[] => {
    const pending = bets.filter((b) => b.status === "pending");
    const active = bets.filter((b) => b.status === "accepted");
    const needsConfirmation = bets.filter(
      (b) => b.status === "proposed_result"
    );
    const resolved = bets.filter(
      (b) =>
        b.status === "resolved" &&
        Date.now() - b.updatedAt < 7 * 24 * 60 * 60 * 1000
    );
    const disputed = bets.filter((b) => b.status === "disputed");

    const result: BetSection[] = [];
    if (pending.length > 0) result.push({ title: "Pending", data: pending });
    if (active.length > 0) result.push({ title: "Active", data: active });
    if (needsConfirmation.length > 0)
      result.push({ title: "Needs Confirmation", data: needsConfirmation });
    if (resolved.length > 0)
      result.push({ title: "Resolved (Last 7 Days)", data: resolved });
    if (disputed.length > 0) result.push({ title: "Disputed", data: disputed });

    return result;
  };

  const loadBets = async () => {
    try {
      setLoading(true);
      const bets = await betService.getBetsForUser(currentUser.uid);

      // Preload all opponent users
      const userIds = new Set<string>();
      bets.forEach((b) => {
        userIds.add(b.creatorId);
        userIds.add(b.opponentId);
      });

      const users: Record<string, User> = {};
      for (const userId of Array.from(userIds)) {
        const user = await userService.getUserById(userId);
        if (user) users[userId] = user;
      }
      setUserMap(users);

      setSections(categorizeBets(bets));
    } catch {
      Alert.alert("Error", "Failed to load bets");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadBets();
    }, [currentUser.uid])
  );

  if (loading) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const opponentId =
            item.creatorId === currentUser.uid
              ? item.opponentId
              : item.creatorId;
          const opponent = userMap[opponentId] || null;
          return (
            <BetCard
              bet={item}
              currentUser={currentUser}
              opponent={opponent}
              onPress={() => onSelectBet(item)}
            />
          );
        }}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No bets yet</Text>
            <Text style={styles.emptySubtext}>
              Create a bet with a friend to get started
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  sectionHeader: {
    backgroundColor: "#E5E5EA",
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    textTransform: "uppercase",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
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
