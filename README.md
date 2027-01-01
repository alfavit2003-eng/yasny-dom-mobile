# Ясный Дом — Android build

Private source/build repository for the Expo mobile app.

## First-time setup

1. Upload the archive `yasny-dom-mobile-test-v9.zip` to the repository root.
2. In GitHub repository Settings → Secrets and variables → Actions, create a repository secret named `EXPO_TOKEN`.
3. Create an Expo access token at https://expo.dev/settings/access-tokens. Never commit or paste the token into source files or chat.
4. Open Actions → Build Android APK → Run workflow.

The workflow extracts the V9 project, installs dependencies, runs the included loyalty and subscription tests, links the Expo project, builds an internal Android APK with EAS, and saves the APK as a GitHub Actions artifact.

## Important

- The repository is private.
- The APK is an internal test build, not a Play Store release.
- This build workflow does not activate real point deductions. Server-side order pricing and the current order transaction still need review and validation before real customer use.
- Do not put service-role keys, Expo tokens, passwords, or other secrets in the repository.
