import {
  doc,
  query,
  collection,
  where,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { Friendship, User } from "../types/models";

export const friendService = {
  async getFriendships(userId: string): Promise<Friendship[]> {
    const q = query(
      collection(db, "friendships"),
      where("status", "==", "accepted"),
      where("userAId", "==", userId)
    );
    const q2 = query(
      collection(db, "friendships"),
      where("status", "==", "accepted"),
      where("userBId", "==", userId)
    );

    const snap1 = await getDocs(q);
    const snap2 = await getDocs(q2);

    const friendships: Friendship[] = [];
    snap1.forEach((doc) => friendships.push(doc.data() as Friendship));
    snap2.forEach((doc) => friendships.push(doc.data() as Friendship));

    return friendships;
  },

  async getFriendIds(userId: string): Promise<string[]> {
    const friendships = await this.getFriendships(userId);
    return friendships.map((f) =>
      f.userAId === userId ? f.userBId : f.userAId
    );
  },

  async addFriend(
    userId: string,
    friendEmail: string,
    friendUser: User
  ): Promise<void> {
    // MVP: immediately create friendship as "accepted"
    const friendshipId = `${userId}_${friendUser.uid}`;
    const friendship: Friendship = {
      id: friendshipId,
      userAId: userId,
      userBId: friendUser.uid,
      createdAt: Date.now(),
      status: "accepted",
    };

    await setDoc(doc(db, "friendships", friendshipId), friendship);
  },

  async isFriend(userId: string, potentialFriendId: string): Promise<boolean> {
    const q1 = query(
      collection(db, "friendships"),
      where("userAId", "==", userId),
      where("userBId", "==", potentialFriendId),
      where("status", "==", "accepted")
    );
    const q2 = query(
      collection(db, "friendships"),
      where("userAId", "==", potentialFriendId),
      where("userBId", "==", userId),
      where("status", "==", "accepted")
    );

    const snap1 = await getDocs(q1);
    const snap2 = await getDocs(q2);

    return !snap1.empty || !snap2.empty;
  },
};
