import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Bet, User } from "@/src/types/models";

interface BetCardProps {
  bet: Bet;
  currentUser: User;
  opponent: User | null;
  onPress: () => void;
}

export const BetCard: React.FC<BetCardProps> = ({
  bet,
  currentUser,
  opponent,
  onPress,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "#FF9500";
      case "accepted":
        return "#34C759";
      case "proposed_result":
        return "#FF3B30";
      case "resolved":
        return "#5AC8FA";
      case "disputed":
        return "#FF2D55";
      case "declined":
        return "#8E8E93";
      default:
        return "#007AFF";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending":
        return "Pending";
      case "accepted":
        return "Active";
      case "proposed_result":
        return "Needs Confirmation";
      case "resolved":
        return "Resolved";
      case "disputed":
        return "Disputed";
      case "declined":
        return "Declined";
      default:
        return status;
    }
  };

  const isPastDeadline =
    bet.deadline && bet.deadline < Date.now() && bet.status !== "resolved";

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.opponentName}>
            {opponent?.displayName || "Unknown"}
          </Text>
          <Text style={styles.statement} numberOfLines={2}>
            {bet.statement}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(bet.status) },
          ]}
        >
          <Text style={styles.statusText}>{getStatusLabel(bet.status)}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View>
          <Text style={styles.stakeLabel}>Stake</Text>
          <Text style={styles.stakeValue}>
            {bet.stakeAmount} {bet.stakeUnit}
          </Text>
        </View>
        {bet.deadline && (
          <View>
            <Text style={styles.deadlineLabel}>
              {isPastDeadline ? "Past deadline" : "Deadline"}
            </Text>
            <Text style={styles.deadlineValue}>
              {new Date(bet.deadline).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
    marginRight: 8,
  },
  opponentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  statement: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFF",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
    paddingTop: 12,
  },
  stakeLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
  },
  stakeValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  deadlineLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
  },
  deadlineValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
});
