# V5.0.7 Basic Mobile HUD prototype

2026-12-21. Standalone Canvas perspective lab, not full game engine. Approved camera 131%, exact baseline.json. Move and charge, simple bot return, dash, ultimate. Menu > Config UI: drag components, size and opacity, camera, joystick sensitivity/deadzone/range/type, mirror, save local, copy JSON, reset. Normalized centers with safe-area and edge clamp. Charge follows hero using baseline screen reference. Landscape only. No changes to PC or Mobile Staging. Full art, resource preload and performance not included. Actual iPhone validation required.

Build: node --check main.mjs && node test.mjs

## Config Sync 5.0.7-sync.1
- Client keeps prior localStorage config. Open the provided pairing URL once, then use Lưu & gửi. Server response receipt (id/savedAt) is shown only after success. Failure leaves local copy and retry available.
- Separate free Render Node service, CORS restricted to HUD Lab, key in Render environment and paired browser only. API POST /api/config; GET /api/config/latest (both X-HUD-Key). No personal data, only HUD config. Authenticated owner can read HUD_CONFIG_SAVED journal via Render logs; HUD_CONFIG_TEST is separate. Free instance filesystem is ephemeral and log retention finite; local browser copy is backup, no guarantee of permanent server storage. Ask about permanent database after prototype. No changes PC/K17 or Mobile Staging.
- Test: node --check main.mjs && node test.mjs && node test-sync.mjs.
