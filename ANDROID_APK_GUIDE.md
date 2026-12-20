# সহজ হিসাব (Sohoj Hisab) — Android APK

## Direct APK Download (Ready to Install)
The compiled, signed Android APK is already built in the root of this project:

- **`sohoj-hisab.apk`** (Android 7.0+ / API 24–34, signed with APK Signature Scheme v2 & v3)

### How to Install on Your Android Phone
1. Download **`sohoj-hisab.apk`** from the Code section to your Android phone.
2. Tap the downloaded `sohoj-hisab.apk` file in your phone's **Files** or **Downloads** app.
3. If Android asks for permission to install apps from your browser/file manager, tap **Settings** → enable **Allow from this source** → go back and tap **Install**.
4. Open **সহজ হিসাব** from your home screen — it works completely offline and exports CSV reports straight to your phone's `Downloads` folder.

## Android Source & Automated CI Rebuild
- Native Android WebView wrapper source lives in `android-apk/` (`AndroidManifest.xml`, `MainActivity.java`, adaptive launcher icons, and Material theme).
- A Capacitor + GitHub Actions workflow (`.github/workflows/build-android-apk.yml`) is also included if you later push the repository to GitHub.
