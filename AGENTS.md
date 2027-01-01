# Working on CyberCritters

- Read [the project overview](docs/CYBERCRITTERS_PROJECT_OVERVIEW.md). Check the branch, status, current roster and live object registry before editing. Preserve unrelated changes.
- Extend the existing static site. Keep the room geometry, camera settings, active pet, saves, claim ledger and game entry points intact. Use the existing animation frame and object actions.
- Keep visitor identity in visitor.js. The room needs only the nickname. Leave authentication, ownership, moderation, origin checks, CSP and Firestore restrictions intact. Never log tokens or ship secrets.
- Use published JSON feeds. Render visitor data with textContent. Add event listeners in external scripts. Refresh asset query tokens using the first 12 hex digits of each file’s MD5, dependencies first.
- Run relevant Node and Chrome tests from this directory. Verify real controls, saved state, mobile layout and reduced motion. Compare failures with the starting revision before changing tests.
- Do not commit, push, merge, publish or deploy without an explicit request.
