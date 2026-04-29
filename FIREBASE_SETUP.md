# 🔥 Firebase Setup Guide for Mini Mind

## Step 1: Create Firebase Project
1. Go to **https://console.firebase.google.com**
2. Click **"Create a project"** (or "Add project")
3. Name it **"mini-mind"** → Click Continue
4. Disable Google Analytics (optional) → Click Create Project

## Step 2: Enable Google Sign-In
1. In your Firebase project, go to **Authentication** (left sidebar)
2. Click **"Get Started"**
3. Click **Google** under "Sign-in method"
4. Toggle **Enable** → Select your email as support email
5. Click **Save**

## Step 3: Get Firebase Config
1. Go to **Project Settings** (gear icon at top-left)
2. Scroll down to **"Your apps"** → Click the **Web icon** `</>`
3. Name it **"mini-mind-web"** → Click **Register app**
4. Copy the `firebaseConfig` object shown

## Step 4: Update app.js
Replace the placeholder config in `app.js` (lines 14-20) with your real config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_REAL_KEY",
  authDomain: "mini-mind-xxxxx.firebaseapp.com",
  projectId: "mini-mind-xxxxx",
  storageBucket: "mini-mind-xxxxx.appspot.com",
  messagingSenderId: "xxxxxxxxxxxx",
  appId: "1:xxxxxxxxxxxx:web:xxxxxxxxxxxx"
};
```

## Step 5: Add Authorized Domain (for Vercel)
1. Go to **Authentication** → **Settings** → **Authorized domains**
2. Add your Vercel domain: `ai-chatbot-hub-sand.vercel.app`

## Step 6: Redeploy
Run: `vercel deploy --yes --prod` from the project folder
