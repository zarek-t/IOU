import React from "react";
import { View, Text, StyleSheet, Switch } from "react-native";
import { LedgerEntry, User } from "../types/models";

interface LedgerEntryComponentProps {
  entry: LedgerEntry;
  currentUser: User;
  otherUser: User | null;
  onToggleSettled?: (entryId: string) => void;
}

export const LedgerEntryComponent: React.FC<LedgerEntryComponentProps> = ({
  entry,
  currentUser,
  otherUser,
  onToggleSettled,
}) => {
  const isUserOwed = entry.toUserId === currentUser.uid;
  const amount = entry.amount;
  const unit = entry.unit;

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.description}>
          {isUserOwed
            ? `${otherUser?.displayName} owes you`
            : `You owe ${otherUser?.displayName}`}
        </Text>
        <Text
          style={[
            styles.amount,
            isUserOwed ? styles.amountPositive : styles.amountNegative,
          ]}
        >
          {isUserOwed ? "+" : "-"}
          {amount} {unit}
        </Text>
        <Text style={styles.date}>
          {new Date(entry.createdAt).toLocaleDateString()}
        </Text>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            styles.status,
            { color: entry.status === "settled" ? "#34C759" : "#FF9500" },
          ]}
        >
          {entry.status === "settled" ? "Settled" : "Unsettled"}
        </Text>
        {onToggleSettled && isUserOwed && entry.status === "unsettled" && (
          <Switch
            value={false}
            onValueChange={() => onToggleSettled(entry.id)}
            style={styles.switch}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFF",
    padding: 12,
    marginVertical: 6,
    marginHorizontal: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  left: {
    flex: 1,
  },
  right: {
    alignItems: "flex-end",
    marginLeft: 12,
  },
  description: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginBottom: 4,
  },
  amount: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  amountPositive: {
    color: "#34C759",
  },
  amountNegative: {
    color: "#FF3B30",
  },
  date: {
    fontSize: 12,
    color: "#999",
  },
  status: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 4,
  },
  switch: {
    marginTop: 4,
  },
});
