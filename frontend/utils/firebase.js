import { initializeApp, getApps } from "firebase/app"
import { getAuth, GoogleAuthProvider } from "firebase/auth"

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY
let auth = null
let googleProvider = null

if (apiKey && apiKey.trim().length > 5 && !apiKey.includes("add your")) {
    const firebaseConfig = {
        apiKey,
        authDomain: "cortexai-172f9.firebaseapp.com",
        projectId: "cortexai-172f9",
        storageBucket: "cortexai-172f9.firebasestorage.app",
        messagingSenderId: "428104212065",
        appId: "1:428104212065:web:7948e58a8bb47cda0d1420"
    }
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
    auth = getAuth(app)
    googleProvider = new GoogleAuthProvider()
}

export const isFirebaseEnabled = Boolean(auth && googleProvider)
export { auth, googleProvider }
