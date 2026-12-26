import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  type AuthError,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  type DocumentData,
} from "firebase/firestore";
import { type RentalData } from "./../type";

const firebaseConfig = {
  apiKey: "AIzaSyAKE9orZTVWe57LMfP3XZlFzBdm7I9WmXs",
  authDomain: "hoadontro.firebaseapp.com",
  projectId: "hoadontro",
  storageBucket: "hoadontro.firebasestorage.app",
  messagingSenderId: "699809692911",
  appId: "1:699809692911:web:6a6f9bd6ce82e3980c6f1a",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

export const signInWithGoogle = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
};

/** True when the user simply closed / cancelled the Google popup. */
export const isPopupDismissed = (err: unknown) => {
  const code = (err as AuthError | undefined)?.code;
  return (
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request" ||
    code === "auth/user-cancelled"
  );
};

export const saveToFirestore = async <T extends DocumentData>(
  uid: string,
  data: T,
) => {
  if (!uid) throw new Error("A valid User UID is required.");
  const userDocRef = doc(db, "users", uid);
  const sanitizedData = JSON.parse(JSON.stringify(data));
  await setDoc(userDocRef, sanitizedData);
};

export const loadFromFirestore = async (uid: string) => {
  const userDocRef = doc(db, "users", uid);
  const snap = await getDoc(userDocRef);
  if (snap.exists()) {
    return snap.data() as RentalData;
  }
  return null;
};

export const subscribeToFirestore = (
  uid: string,
  onData: (data: RentalData | null) => void,
) => {
  const userDocRef = doc(db, "users", uid);
  return onSnapshot(
    userDocRef,
    (snap) => {
      onData(snap.exists() ? (snap.data() as RentalData) : null);
    },
    (err) => {
      console.error("Firestore onSnapshot error:", err);
    },
  );
};
