// firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc, writeBatch } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "YOUR_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "…",
  appId: "…"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// --- Inventory ---
export function subscribeToInventory(profileId, cb) {
  const inventoryCollection = collection(db, "profiles", profileId, "inventory");
  return onSnapshot(inventoryCollection, (snap) => {
    const items = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    cb(items);
  });
}

export async function addInventoryItems(profileId, items) {
  const inventoryCollection = collection(db, "profiles", profileId, "inventory");
  const batch = writeBatch(db);
  items.forEach(item => {
    const newDocRef = doc(inventoryCollection);
    batch.set(newDocRef, item);
  });
  await batch.commit();
}

export async function updateInventoryItems(profileId, items) {
  const batch = writeBatch(db);
  items.forEach(item => {
    const { id, ...itemData } = item;
    if (id) {
      const itemRef = doc(db, "profiles", profileId, "inventory", id);
      batch.update(itemRef, itemData);
    }
  });
  await batch.commit();
}


export async function deleteInventoryItems(profileId, itemIds) {
    const batch = writeBatch(db);
    itemIds.forEach(id => {
        const itemRef = doc(db, "profiles", profileId, "inventory", id);
        batch.delete(itemRef);
    });
    await batch.commit();
}
