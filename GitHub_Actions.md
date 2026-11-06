# Multi-Platform CI/CD & Production Code-Signing Workflow (`GitHub_Actions.md`)

This guide provides a complete, production-ready **GitHub Actions** pipeline for **KayBiT_Biometric2** across **macOS, Windows, Linux, iOS, and Android**, including Base64 secret management, automated version increments via `${{ github.run_number }}`, TestFlight & Google Play Internal Testing distribution, GitHub Releases with automated changelogs, and Slack/Discord/Email notifications.

---

## 1. Secure Secret Preparation (Bash & PowerShell)

**Never commit raw `.p12`, `.mobileprovision`, `.keystore`, `.jks`, or `.pfx` files to GitHub.** Convert them into Base64 strings locally, store them in **GitHub Repository Secrets**, and decode them into runner memory/temp directories during CI execution.

### A. Encoding Certificates & Keystores to Base64

#### Bash (macOS / Linux)
```bash
# 1. iOS Distribution Certificate (.p12) -> copy to clipboard
base64 -i ios_distribution.p12 | pbcopy   # macOS
base64 -w 0 ios_distribution.p12          # Linux

# 2. iOS Provisioning Profile (.mobileprovision)
base64 -w 0 KayBiT_AppStore.mobileprovision

# 3. Generate Android Upload Keystore & encode to Base64
keytool -genkey -v -keystore kaybit-release.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias kaybit-key
base64 -w 0 kaybit-release.jks
```

#### PowerShell (Windows)
```powershell
# 1. iOS or Windows Certificate (.p12 / .pfx) -> copy to clipboard
[Convert]::ToBase64String([IO.File]::ReadAllBytes("ios_distribution.p12")) | Set-Clipboard

# 2. iOS Provisioning Profile (.mobileprovision)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("KayBiT_AppStore.mobileprovision")) | Set-Clipboard

# 3. Generate Android Upload Keystore & encode to Base64
keytool -genkey -v -keystore kaybit-release.jks `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias kaybit-key
[Convert]::ToBase64String([IO.File]::ReadAllBytes("kaybit-release.jks")) | Set-Clipboard
```

### B. Decoding Secrets On-the-Fly in Runner Memory

#### Bash (macOS / Linux Runners)
```bash
echo "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$RUNNER_TEMP/kaybit-release.jks"
```

#### PowerShell (Windows Runner)
```powershell
[IO.File]::WriteAllBytes("$env:RUNNER_TEMP\kaybit-release.jks", [Convert]::FromBase64String($env:ANDROID_KEYSTORE_BASE64))
```

---

## 2. Required GitHub Repository Secrets

Configure these under **Settings → Secrets and variables → Actions**:

| Secret Name | Platform | Description |
| :--- | :--- | :--- |
| `IOS_P12_BASE64` | iOS | Base64-encoded Apple Distribution `.p12` certificate |
| `IOS_P12_PASSWORD` | iOS | Password for the `.p12` certificate |
| `IOS_PROVISION_PROFILE_BASE64` | iOS | Base64-encoded `.mobileprovision` profile |
| `APPLE_TEAM_ID` | iOS | 10-character Apple Developer Team ID |
| `IOS_BUNDLE_ID` | iOS | App Bundle Identifier (e.g. `com.kaybit.biometric`) |
| `IOS_PROVISIONING_PROFILE_NAME` | iOS | Exact Provisioning Profile name |
| `APPSTORE_ISSUER_ID` | iOS | App Store Connect API Issuer ID |
| `APPSTORE_KEY_ID` | iOS | App Store Connect API Key ID |
| `APPSTORE_PRIVATE_KEY` | iOS | Contents of `AuthKey_XXXXXX.p8` |
| `ANDROID_KEYSTORE_BASE64` | Android | Base64-encoded `.jks` upload keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Android | Keystore password |
| `ANDROID_KEY_ALIAS` | Android | Key alias (e.g. `kaybit-key`) |
| `ANDROID_KEY_PASSWORD` | Android | Key password |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Android | Google Play Console Service Account JSON |
| `SLACK_WEBHOOK_URL` | Notify | Slack Incoming Webhook URL |
| `DISCORD_WEBHOOK_URL` | Notify | Discord Webhook URL |
| `SMTP_SERVER` / `SMTP_USERNAME` / `SMTP_PASSWORD` / `NOTIFY_EMAIL` | Notify | Email notification credentials |

---

## 3. Dynamic `exportOptions.plist` Template (iOS)

Do **not** hardcode your Team ID, Bundle ID, or Provisioning Profile Name in git. Store a template `ios/exportOptions.template.plist` and inject secrets dynamically during the workflow:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store</string>
  <key>teamID</key>
  <string>__APPLE_TEAM_ID__</string>
  <key>uploadBitcode</key>
  <false/>
  <key>uploadSymbols</key>
  <true/>
  <key>signingStyle</key>
  <string>manual</string>
  <key>provisioningProfiles</key>
  <dict>
    <key>__IOS_BUNDLE_ID__</key>
    <string>__IOS_PROVISIONING_PROFILE_NAME__</string>
  </dict>
</dict>
</plist>
```

---

## 4. Complete `.github/workflows/multiplatform-release.yml`

```yaml
name: KayBiT Multi-Platform Build, Sign & Release

on:
  push:
    branches: [main]
    tags: ['v*']
  release:
    types: [published]
  workflow_dispatch:

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  # ============================================================================
  # 1. macOS Runner: iOS (.ipa -> TestFlight) & macOS Universal (.dmg / .app)
  # ============================================================================
  build-macos-ios:
    name: macOS Universal & iOS (.ipa)
    runs-on: macos-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Setup Rust Toolchain (Universal macOS)
        uses: dtolnay/rust-toolchain@stable
        with:
          targets: aarch64-apple-darwin,x86_64-apple-darwin

      - name: Install Dependencies & Build Web Assets
        run: |
          npm ci
          npm run build

      - name: Increment Build Integer (${{ github.run_number }})
        run: |
          node -e "
            const fs = require('fs');
            const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            const base = pkg.version.split('-')[0];
            pkg.version = base;
            fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
          "
          # Update Tauri version & iOS CFBundleVersion
          if [ -f "src-tauri/tauri.conf.json" ]; then
            node -e "
              const fs = require('fs');
              const conf = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json', 'utf8'));
              conf.version = conf.version.split('+')[0];
              fs.writeFileSync('src-tauri/tauri.conf.json', JSON.stringify(conf, null, 2) + '\n');
            "
          fi

      - name: Build macOS Universal Binary (.dmg & .app)
        uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          args: --target universal-apple-darwin

      - name: Import Apple Code-Signing Certificates & Provisioning Profile
        uses: apple-actions/import-codesign-certs@v2
        with:
          p12-file-base64: ${{ secrets.IOS_P12_BASE64 }}
          p12-password: ${{ secrets.IOS_P12_PASSWORD }}

      - name: Install Provisioning Profile & Generate Dynamic exportOptions.plist
        env:
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
          IOS_BUNDLE_ID: ${{ secrets.IOS_BUNDLE_ID }}
          IOS_PROVISIONING_PROFILE_NAME: ${{ secrets.IOS_PROVISIONING_PROFILE_NAME }}
        run: |
          mkdir -p ~/Library/MobileDevice/Provisioning\ Profiles
          echo "${{ secrets.IOS_PROVISION_PROFILE_BASE64 }}" | base64 --decode > ~/Library/MobileDevice/Provisioning\ Profiles/kaybit.mobileprovision

          # Inject secrets dynamically into exportOptions.plist
          sed -e "s|__APPLE_TEAM_ID__|${APPLE_TEAM_ID}|g" \
              -e "s|__IOS_BUNDLE_ID__|${IOS_BUNDLE_ID}|g" \
              -e "s|__IOS_PROVISIONING_PROFILE_NAME__|${IOS_PROVISIONING_PROFILE_NAME}|g" \
              ios/exportOptions.template.plist > "$RUNNER_TEMP/exportOptions.plist"

      - name: Sync Capacitor iOS, Set Build Number & Archive .ipa
        run: |
          npx cap sync ios
          cd ios/App
          agvtool new-version -all ${{ github.run_number }}
          xcodebuild -workspace App.xcworkspace \
            -scheme App \
            -configuration Release \
            -sdk iphoneos \
            -archivePath "$RUNNER_TEMP/KayBiT.xcarchive" \
            archive
          xcodebuild -exportArchive \
            -archivePath "$RUNNER_TEMP/KayBiT.xcarchive" \
            -exportOptionsPlist "$RUNNER_TEMP/exportOptions.plist" \
            -exportPath "$RUNNER_TEMP/ios-build"

      - name: Upload iOS .ipa to TestFlight
        uses: apple-actions/upload-testflight-build@v1
        with:
          app-path: ${{ runner.temp }}/ios-build/App.ipa
          issuer-id: ${{ secrets.APPSTORE_ISSUER_ID }}
          api-key-id: ${{ secrets.APPSTORE_KEY_ID }}
          api-private-key: ${{ secrets.APPSTORE_PRIVATE_KEY }}

      - name: Upload macOS .dmg Artifact
        uses: actions/upload-artifact@v4
        with:
          name: macos-universal-dmg
          path: src-tauri/target/universal-apple-darwin/release/bundle/dmg/*.dmg

  # ============================================================================
  # 2. Windows Runner: Tauri Windows (.exe & .msi)
  # ============================================================================
  build-windows:
    name: Windows (.exe & .msi)
    runs-on: windows-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Setup Rust Toolchain (MSVC + WiX/NSIS)
        uses: dtolnay/rust-toolchain@stable
        with:
          targets: x86_64-pc-windows-msvc

      - name: Install Dependencies & Build Web Assets
        run: |
          npm ci
          npm run build

      - name: Build Windows .exe & .msi via Tauri
        uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          args: --bundles msi,nsis

      # Note: Tauri outputs .msi and .exe installers automatically.
      # Windows SmartScreen flags unsigned installers; to bypass this later,
      # decode a Base64 Authenticode .pfx in PowerShell and pass it to signtool.exe.

      - name: Upload Windows .msi & .exe Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: windows-installers
          path: |
            src-tauri/target/release/bundle/msi/*.msi
            src-tauri/target/release/bundle/nsis/*.exe

  # ============================================================================
  # 3. Ubuntu Runner: Android (.apk / .aab -> Play Internal) & Linux (.deb / .AppImage + PipeWire)
  # ============================================================================
  build-ubuntu-android-linux:
    name: Android (.aab/.apk) & Linux (.deb/.AppImage)
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Setup Java 17 & Android SDK/NDK
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Install Linux Tauri & PipeWire Dependencies
        run: |
          sudo apt-get update
          sudo apt-get install -y \
            libwebkit2gtk-4.1-dev \
            build-essential \
            curl \
            wget \
            file \
            libxdo-dev \
            libssl-dev \
            libayatana-appindicator3-dev \
            librsvg2-dev \
            libpipewire-0.3-dev \
            libspa-0.2-dev \
            pkg-config

      - name: Setup Rust Toolchain
        uses: dtolnay/rust-toolchain@stable

      - name: Install Dependencies & Build Web Assets
        run: |
          npm ci
          npm run build

      - name: Build Linux .deb & .AppImage (with PipeWire Support)
        uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          args: --bundles deb,appimage

      - name: Sync Capacitor Android & Build Signed .aab / .apk
        env:
          ANDROID_KEYSTORE_BASE64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
        run: |
          echo "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$RUNNER_TEMP/kaybit-release.jks"
          npx cap sync android
          cd android
          ./gradlew bundleRelease assembleRelease \
            -Pandroid.injected.version.code=${{ github.run_number }}

      - name: Sign Android .aab Release
        id: sign_aab
        uses: r0adkll/sign-android-release@v1
        with:
          releaseDirectory: android/app/build/outputs/bundle/release
          signingKeyBase64: ${{ secrets.ANDROID_KEYSTORE_BASE64 }}
          alias: ${{ secrets.ANDROID_KEY_ALIAS }}
          keyStorePassword: ${{ secrets.ANDROID_KEYSTORE_PASSWORD }}
          keyPassword: ${{ secrets.ANDROID_KEY_PASSWORD }}

      - name: Publish Signed .aab to Google Play Internal Testing Track
        uses: r0adkll/upload-google-play@v1
        with:
          serviceAccountJsonPlainText: ${{ secrets.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON }}
          packageName: ${{ secrets.IOS_BUNDLE_ID }}
          releaseFiles: ${{ steps.sign_aab.outputs.signedReleaseFile }}
          track: internal
          status: completed

      - name: Upload Linux .deb & .AppImage Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: linux-packages
          path: |
            src-tauri/target/release/bundle/deb/*.deb
            src-tauri/target/release/bundle/appimage/*.AppImage

  # ============================================================================
  # 4. Publish Desktop Installers & Automated Changelog to GitHub Releases
  # ============================================================================
  publish-github-release:
    name: Publish GitHub Release & Changelog
    needs: [build-macos-ios, build-windows, build-ubuntu-android-linux]
    if: startsWith(github.ref, 'refs/tags/v') || github.event_name == 'release'
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - name: Checkout Full Git History for Changelog
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Download All Desktop Artifacts
        uses: actions/download-artifact@v4
        with:
          path: release-artifacts

      - name: Generate Automated Changelog from Commit Messages
        id: changelog
        run: |
          PREV_TAG=$(git describe --tags --abbrev=0 HEAD^ 2>/dev/null || echo "")
          if [ -n "$PREV_TAG" ]; then
            NOTES=$(git log "${PREV_TAG}..HEAD" --pretty=format:"- %s (%h)" --no-merges)
          else
            NOTES=$(git log -n 20 --pretty=format:"- %s (%h)" --no-merges)
          fi
          {
            echo "CHANGELOG<<EOF"
            echo "## What's Changed (Build #${{ github.run_number }})"
            echo ""
            echo "$NOTES"
            echo "EOF"
          } >> "$GITHUB_OUTPUT"

      - name: Publish Desktop Installers (.msi, .dmg, .AppImage) to GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          body: ${{ steps.changelog.outputs.CHANGELOG }}
          files: |
            release-artifacts/windows-installers/*.msi
            release-artifacts/macos-universal-dmg/*.dmg
            release-artifacts/linux-packages/*.AppImage

  # ============================================================================
  # 5. Team Notifications (Slack, Discord & Email)
  # ============================================================================
  notify-team:
    name: Notify Team on Build Status
    needs: [build-macos-ios, build-windows, build-ubuntu-android-linux]
    if: always()
    runs-on: ubuntu-latest
    steps:
      - name: Determine Overall Build Status
        id: status
        run: |
          if [[ "${{ needs.build-macos-ios.result }}" == "success" && \
                "${{ needs.build-windows.result }}" == "success" && \
                "${{ needs.build-ubuntu-android-linux.result }}" == "success" ]]; then
            echo "STATE=SUCCEEDED" >> "$GITHUB_OUTPUT"
            echo "COLOR=#10B981" >> "$GITHUB_OUTPUT"
          else
            echo "STATE=FAILED" >> "$GITHUB_OUTPUT"
            echo "COLOR=#EF4444" >> "$GITHUB_OUTPUT"
          fi

      - name: Send Slack Notification
        if: secrets.SLACK_WEBHOOK_URL != ''
        uses: slackapi/slack-github-action@v1.27.0
        with:
          payload: |
            {
              "text": "KayBiT_Biometric2 Build #${{ github.run_number }} ${{ steps.status.outputs.STATE }}",
              "attachments": [
                {
                  "color": "${{ steps.status.outputs.COLOR }}",
                  "fields": [
                    { "title": "Branch / Tag", "value": "${{ github.ref_name }}", "short": true },
                    { "title": "Commit", "value": "${{ github.sha }}", "short": true },
                    { "title": "macOS / iOS", "value": "${{ needs.build-macos-ios.result }}", "short": true },
                    { "title": "Windows", "value": "${{ needs.build-windows.result }}", "short": true },
                    { "title": "Android / Linux", "value": "${{ needs.build-ubuntu-android-linux.result }}", "short": true }
                  ]
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
          SLACK_WEBHOOK_TYPE: INCOMING_WEBHOOK

      - name: Send Discord Notification
        if: secrets.DISCORD_WEBHOOK_URL != ''
        env:
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
        run: |
          curl -H "Content-Type: application/json" \
            -d "{\"content\": \"**KayBiT_Biometric2 Build #${{ github.run_number }} ${{ steps.status.outputs.STATE }}** (\`${{ github.ref_name }}\`) — macOS/iOS: ${{ needs.build-macos-ios.result }} | Windows: ${{ needs.build-windows.result }} | Android/Linux: ${{ needs.build-ubuntu-android-linux.result }}\"}" \
            "$DISCORD_WEBHOOK_URL"

      - name: Send Email Notification
        if: secrets.SMTP_SERVER != ''
        uses: dawidd6/action-send-mail@v3
        with:
          server_address: ${{ secrets.SMTP_SERVER }}
          server_port: 587
          username: ${{ secrets.SMTP_USERNAME }}
          password: ${{ secrets.SMTP_PASSWORD }}
          subject: "[KayBiT CI] Build #${{ github.run_number }} ${{ steps.status.outputs.STATE }} (${{ github.ref_name }})"
          to: ${{ secrets.NOTIFY_EMAIL }}
          from: "KayBiT CI/CD <ci@kaybit.dev>"
          body: |
            KayBiT_Biometric2 Multi-Platform Build #${{ github.run_number }} has ${{ steps.status.outputs.STATE }}.
            - macOS & iOS: ${{ needs.build-macos-ios.result }}
            - Windows: ${{ needs.build-windows.result }}
            - Android & Linux: ${{ needs.build-ubuntu-android-linux.result }}
            Run URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```
