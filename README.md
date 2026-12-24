# UDB World

Android APK wrapper + one shared real-time multiplayer server.

- 17 human-selectable countries from the initial player list.
- Remaining independent / UN member countries are initialized as AI countries.
- AI countries make periodic economy, investment, research and diplomacy decisions.
- Shared world state and chat are synchronized over WebSocket.
- Android APK is built by GitHub Actions and connects automatically to the Render server.

## Server
Render Web Service: Node runtime, build `npm install`, start `npm start`.
The server listens on `process.env.PORT`. Health endpoint: `/health`.

## APK
Open GitHub > Actions > Build UDB Android APK > Run workflow. Download the `UDB-World-APK` artifact after the workflow succeeds. This is a debug APK for testing, not a Play Store release.

## Important
The current public Render endpoint is not cryptographically restricted to APK installations. An APK can be inspected and its server address extracted. Restricting access to invited players requires server-side account/invite authentication; app-only access cannot be guaranteed by hiding the URL in the APK. Render free filesystem storage may reset on redeploy/restart; use managed PostgreSQL for durable world saves.
