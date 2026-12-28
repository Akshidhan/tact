import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getMessaging,
  isSupported,
  type Messaging,
} from "firebase/messaging";
import { getFirebaseConfig } from "@/lib/firebase/config";

let cachedMessaging: Messaging | null = null;

function getFirebaseApp(): FirebaseApp | null {
  const config = getFirebaseConfig();
  if (!config) {
    return null;
  }

  return getApps().length > 0 ? getApps()[0] : initializeApp(config);
}

export async function getClientMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (cachedMessaging) {
    return cachedMessaging;
  }

  const supported = await isSupported();
  if (!supported) {
    return null;
  }

  const app = getFirebaseApp();
  if (!app) {
    return null;
  }

  cachedMessaging = getMessaging(app);
  return cachedMessaging;
}
