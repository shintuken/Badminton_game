# Product social link preview — 21/12/2026
- Production main only: HTML server-generated Open Graph + Twitter Card tags on all device routes. Canonical shared URL unchanged: https://shuttle-legends-play.onrender.com/.
- Image: existing user-approved initial-loading.webp (five champions art), resized without cropping to 1200×675 JPEG at dist/art/social-preview.jpg for crawler compatibility. Not added to initial loading tasks.
- Test: node test-release.mjs verifies both devices, crawler HTML, image MIME and bytes. Third-party messaging apps control preview caching/layout and may require refresh.
- No gameplay, staging or UI changes.
