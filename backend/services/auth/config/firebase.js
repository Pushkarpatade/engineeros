import { cert, getApps, initializeApp } from "firebase-admin/app"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
let firebaseApp = null

try {
    if (getApps().length > 0) {
        firebaseApp = getApps()[0]
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
        firebaseApp = initializeApp({ credential: cert(parsed) })
    } else {
        const keyPath = path.resolve(__dirname, "../serviceAccountKey.json")
        if (fs.existsSync(keyPath)) {
            const raw = fs.readFileSync(keyPath, "utf-8")
            firebaseApp = initializeApp({ credential: cert(JSON.parse(raw)) })
        } else {
            console.log("[Auth] Firebase Admin skipped (no serviceAccountKey.json). Guest & Email auth active.")
        }
    }
} catch (error) {
    console.warn("[Auth] Firebase Admin init failed, falling back to Guest & Email auth:", error.message)
}

export const app = firebaseApp
