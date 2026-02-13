import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from "react-native";
import { betService } from "@/src/services/betService";
import { userService } from "@/src/services/userService";
import { LoadingSpinner } from "@/src/components/LoadingSpinner";
import { Bet, User, BetResult } from "@/src/types/models";

interface BetDetailScreenProps {
  bet: Bet;
  currentUser: User;
  onBack: () => void;
  onBetUpdated: () => void;
}

export const BetDetailScreen: React.FC<BetDetailScreenProps> = ({
  bet,
  currentUser,
  onBack,
  onBetUpdated,
}) => {
  const [loading, setLoading] = useState(false);
  const [opponent, setOpponent] = useState<User | null>(null);

  React.useEffect(() => {
    const loadOpponent = async () => {
      const opponentId =
        bet.creatorId === currentUser.uid ? bet.opponentId : bet.creatorId;
      const user = await userService.getUserById(opponentId);
      setOpponent(user);
    };
    loadOpponent();
  }, [bet, currentUser.uid]);

  const isCreator = bet.creatorId === currentUser.uid;
  const isPastDeadline = bet.deadline && bet.deadline < Date.now();

  const handleAccept = async () => {
    setLoading(true);
    try {
      await betService.acceptBet(bet.id);
      Alert.alert("Success", "Bet accepted!");
      onBetUpdated();
      onBack();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    setLoading(true);
    try {
      await betService.declineBet(bet.id);
      Alert.alert("Declined", "Bet declined");
      onBetUpdated();
      onBack();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProposeOutcome = (result: BetResult) => {
    Alert.alert(
      "Confirm Outcome",
      `Propose that ${
        result === "creator_wins"
          ? "you"
          : result === "opponent_wins"
          ? opponent?.displayName
          : "this bet is void"
      }?`,
      [
        { text: "Cancel", onPress: () => {} },
        {
          text: "Propose",
          onPress: async () => {
            setLoading(true);
            try {
              await betService.proposeBetOutcome(
                bet.id,
                currentUser.uid,
                result
              );
              Alert.alert("Success", "Outcome proposed!");
              onBetUpdated();
              onBack();
            } catch (error: any) {
              Alert.alert("Error", error.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmOutcome = async () => {
    setLoading(true);
    try {
      await betService.confirmBetOutcome(bet.id, currentUser.uid);
      Alert.alert("Success", "Outcome confirmed!");
      onBetUpdated();
      onBack();
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDispute = async () => {
    Alert.alert(
      "Dispute Bet",
      "Mark this bet as disputed. You'll need to resolve it with your friend offline.",
      [
        { text: "Cancel", onPress: () => {} },
        {
          text: "Dispute",
          onPress: async () => {
            setLoading(true);
            try {
              await betService.disputeBet(bet.id);
              Alert.alert("Disputed", "Bet marked as disputed");
              onBetUpdated();
              onBack();
            } catch (error: any) {
              Alert.alert("Error", error.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading) return <LoadingSpinner />;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.opponentName}>{opponent?.displayName}</Text>
          <Text style={styles.statement}>{bet.statement}</Text>

          <View style={styles.detailsRow}>
            <View>
              <Text style={styles.label}>Stake</Text>
              <Text style={styles.value}>
                {bet.stakeAmount} {bet.stakeUnit}
              </Text>
            </View>
            {bet.deadline && (
              <View>
                <Text style={styles.label}>
                  {isPastDeadline ? "Past Deadline" : "Deadline"}
                </Text>
                <Text style={styles.value}>
                  {new Date(bet.deadline).toLocaleDateString()}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.statusSection}>
            <Text style={styles.statusLabel}>Status: {bet.status}</Text>
          </View>
        </View>

        {/* PENDING - Opponent can accept/decline */}
        {bet.status === "pending" && !isCreator && (
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.button, styles.acceptButton]}
              onPress={handleAccept}
            >
              <Text style={styles.buttonText}>Accept Bet</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.declineButton]}
              onPress={handleDecline}
            >
              <Text style={styles.buttonText}>Decline Bet</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ACCEPTED - Can propose outcome */}
        {bet.status === "accepted" && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionTitle}>Propose Outcome</Text>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={() => handleProposeOutcome("creator_wins")}
            >
              <Text style={styles.buttonText}>
                {isCreator ? "You Won" : `${opponent?.displayName} Won`}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={() => handleProposeOutcome("opponent_wins")}
            >
              <Text style={styles.buttonText}>
                {isCreator ? `${opponent?.displayName} Won` : "You Won"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={() => handleProposeOutcome("void")}
            >
              <Text style={styles.buttonText}>Void the Bet</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* PROPOSED RESULT - Other party confirms or disputes */}
        {bet.status === "proposed_result" && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionTitle}>
              {bet.proposedOutcome?.proposedById === currentUser.uid
                ? "Waiting for confirmation..."
                : "Confirm or Dispute Outcome"}
            </Text>
            {bet.proposedOutcome?.proposedById !== currentUser.uid && (
              <>
                <TouchableOpacity
                  style={[styles.button, styles.acceptButton]}
                  onPress={handleConfirmOutcome}
                >
                  <Text style={styles.buttonText}>Confirm Outcome</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.declineButton]}
                  onPress={handleDispute}
                >
                  <Text style={styles.buttonText}>Dispute</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* DISPUTED */}
        {bet.status === "disputed" && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionTitle}>
              Resolve this with your friend offline, then mark as resolved
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F8F8",
  },
  content: {
    padding: 16,
  },
  backButton: {
    marginBottom: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  opponentName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  statement: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
    marginBottom: 16,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
    paddingTop: 12,
  },
  label: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  statusSection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
  },
  statusLabel: {
    fontSize: 14,
    color: "#666",
    textTransform: "capitalize",
  },
  actionsContainer: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
    textAlign: "center",
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 8,
  },
  primaryButton: {
    backgroundColor: "#007AFF",
  },
  acceptButton: {
    backgroundColor: "#34C759",
  },
  declineButton: {
    backgroundColor: "#FF3B30",
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
