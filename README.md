# UDB World

A real-time multiplayer country simulation with 17 player seats and AI-managed countries.

## Implemented game systems

- Country seat selection and PIN-based seat lock.
- Live world state and chat over WebSocket.
- Treasury, tax rates, central-bank policy rate, money issuance, inflation pressure, currency index, and reserves.
- Six-part public-budget allocation with daily effects on stability, support, population, and GDP.
- Income, corporate, customs, and VAT tax categories.
- Commodity market indexes for oil, gas, food, rare earth materials, and semiconductors.
- Hourly in-game clock ticks, daily treasury settlement, and a seven-day country budget ledger.
- Construction projects: farms, power plants, factories, ports, hospitals, and universities, with operating costs and recurring output.
- Bilateral trade-route offers, acceptance, timed contracts, and daily settlement.
- AI countries expand infrastructure, research technology, adjust stability, and send or accept trade-route offers.
- Bilateral loans with due dates, interest, repayment, and default consequences.
- Alliances with invitations, acceptance, a five-country cap, and exit.
- Private diplomacy messages, hidden protocol offers, intelligence reports, economic restrictions, international proposals, voting, and veto.
- Abstract in-game crisis stages, security-readiness scores, ceasefire, and reparations. This is a numeric game simulation and does not model real-world weapons or tactics.
- Technology branches, patents, technology licensing, and special economic zones.
- Elections, government support, stability events, global market shocks, and news headlines.
- Scheduled country orders, private objective cards, season scores, leaderboards, map overlays, decision previews, and JSON snapshot export.

## Server

Render Web Service: Node runtime, build `npm install`, start `npm start`.
The server listens on `process.env.PORT`. Health endpoint: `/health` (includes the deployed build identifier and simulation clock).
A sanitized public world snapshot can be exported from `/snapshot`.

## Mobile

Android APK wrapper uses Capacitor. Open GitHub Actions > Build UDB Android APK and download the artifact after a successful workflow. It is a debug build, not a Play Store release.
On iPhone, the web app can be added to the Home Screen from Safari; this is a web app, not a native iOS binary.

## Important deployment limits

- The public Render service must successfully deploy the latest commit for new code to appear. Auto-deploy behavior and the current live commit are shown in the Render dashboard.
- Render's default filesystem is ephemeral. The current `world-state.json` save can be lost on restart or redeploy unless a persistent disk or managed database is configured.
- A durable multi-player season archive and full restore workflow require persistent database storage and an authenticated administrator flow. The exported JSON is a sanitized public snapshot and does not include PINs or private pacts.
- PINs lock the 17 country seats, but this is not full account authentication. Do not reuse personal passwords as country PINs.
