# Shuttle Legends — Analytics Dashboard V1 & Event Ingestion (`ANALYTICS-001`)

Task: ANALYTICS-001
Target: STG-PC (`develop`) / STG-MOBILE (`feature/mobile`)
Baseline: STG-PC `b5d35d5bf0ca3bbf84983903d97d48cd97fd7769` · STG-MOBILE `64ea37da6b159f13a9eb50010dee8fea34b7c5cb`
Test: PASS — `node test-analytics.mjs` + full STG-PC & STG-MOBILE regression suites + live browser smoke test trên cả PC và Mobile.
Handoff: Thanh & PM review schema, công thức, ảnh chụp Dashboard V1 thực tế và duyệt trước khi push/deploy lên hai nhánh Staging. Main (`PROD-PC` / `PROD-MOBILE`) không thay đổi.

---

## 1. Kiến trúc lưu trữ chi phí thấp ($0/tháng, 0 dependency ngoài)

Repo hiện chạy thuần Node.js `>=18` (`server.mjs` phục vụ static + WebSocket `/ws`, không dùng ORM hay package npm ngoài). Trên Render Free Tier, ổ đĩa container là **ổ tạm (ephemeral)** — bị xóa mỗi lần deploy hoặc ngủ sau 15 phút.

`analytics-store.mjs` cung cấp 4 adapter cắm-chạy (tự chọn qua biến môi trường, **không bao giờ ghi dữ liệu dài hạn lên ổ tạm của Render**):

| Ưu tiên | Chế độ (`storage.mode`) | Biến môi trường kích hoạt | Đặc điểm |
|---|---|---|---|
| 1 | `supabase_postgrest_postgres` | `ANALYTICS_SUPABASE_URL` + `ANALYTICS_SUPABASE_KEY` | **Bền vững ($0 Free Tier)** — gọi HTTPS PostgREST bằng `fetch` sẵn có của Node, `ON CONFLICT (event_id)` chống ghi lặp. |
| 2 | `neon_http_postgres` | `ANALYTICS_NEON_HTTP_URL` + `ANALYTICS_DATABASE_URL` | **Bền vững ($0 Free Tier)** — gọi Neon Serverless HTTPS `/sql` bằng `fetch`, tự tạo bảng `sl_analytics_events` & index `(env, ts)`. |
| 3 | `ndjson_persistent_file` | `ANALYTICS_FILE_PATH` *(chỉ khi không phải Render hoặc `ANALYTICS_PERSISTENT_DISK_MOUNTED=true`)* | Lưu file append-only NDJSON cho máy local hoặc ổ đĩa bền vững đã mount thật. |
| 4 | `render_ephemeral_blocked_memory_only` / `memory_ephemeral` | Mặc định khi chưa gắn DB ngoài | Giữ tối đa `150.000` sự kiện khử trùng lặp trong RAM; trên Render tự động **chặn ghi ổ tạm** và hiện cảnh báo rõ trên Dashboard. |

### SQL Schema (tự động tạo với Neon hoặc chạy 1 lần trên Supabase SQL Editor)
```sql
CREATE TABLE IF NOT EXISTS sl_analytics_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  ts BIGINT NOT NULL,
  received_at BIGINT NOT NULL,
  anon_id TEXT NOT NULL,
  session_id TEXT,
  match_id TEXT,
  platform TEXT NOT NULL,
  mode TEXT NOT NULL,
  env TEXT NOT NULL,
  build TEXT NOT NULL,
  source TEXT NOT NULL,
  props JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_sl_analytics_env_ts ON sl_analytics_events (env, ts);
```

---

## 2. Schema Sự kiện & Quyền riêng tư

Mỗi bản ghi sự kiện đều đi qua `validateEvent()` (whitelist nghiêm ngặt, **loại bỏ mọi trường lạ, không thu tên, email, IP thô hay nội dung chat**):

- `event_id`: ID duy nhất (`ev_*` hoặc `srv_*`), khóa chính chống ghi trùng (`idempotent`).
- `event_type`:
  - Khởi động & phiên: `web_open`, `game_ready` (`props.load_ms`), `boot_error`, `session_start`, `heartbeat` (`visible`, `idle`, `in_match`, `active_delta_ms`, `tab_id`), `session_end` (`close_reason`, `active_delta_ms`).
  - Chọn chế độ & phòng Online: `mode_select`, `room_attempt`, `room_enter_success` (`room_wait_ms`, `role`), `room_enter_error` (`error_code`), `room_reconnect`.
  - Trận đấu / Lượt tập: `match_start` (`lobby_wait_ms`, `submode`, `participants`), `first_valid_serve`, `match_activity`, `match_end` (`end_reason`, `effective_end_ts`, `duration_estimated`).
- `anon_id`: Mã trình duyệt ẩn danh ngẫu nhiên lưu tại `localStorage` (`sl_analytics_anon_v1`).
- `session_id`: Mã phiên chơi (`sl_analytics_session_v1`), tự nối tiếp qua F5 / rớt mạng ngắn nếu chưa quá `ANALYTICS_SESSION_TIMEOUT_MS`.
- `match_id`: Với **Online**, do `server.mjs` cấp phát tại `match_start` (cả Host và Guest dùng chung 1 `match_id`). Với **Bot / Luyện tập**, do client cấp phát.
- `platform` (`pc` | `mobile`), `mode` (`lobby` | `online` | `ai` | `training` | `duo`), `env` (`stg-pc` | `stg-mobile` | `prod` — server gắn cứng, không trộn STG với Production), `build` (`4.11.4` / `5.1.3`), `source` (`client` | `server`).

---

## 3. Công thức các chỉ số trên Dashboard V1 (Múi giờ `Asia/Ho_Chi_Minh`, GMT+7)

### A. Người chơi
1. **Thời lượng phiên chơi trung bình:**
   - **Điều kiện lọc phiên:** Chỉ lấy phiên **đã thực sự bắt đầu ít nhất 1 trận/lượt tập** (`first_valid_serve` ở Online/Bot hoặc bắt đầu lượt `training`) **VÀ đã kết thúc**.
   - **Quy tắc đóng phiên (không phụ thuộc event đóng tab):** Phiên đóng khi nhận `session_end` (mà không có heartbeat nối tiếp sau F5) **HOẶC** không có tín hiệu quá `ANALYTICS_SESSION_TIMEOUT_MS` (mặc định `180s`).
   - **Cách tính thời lượng:** Tổng `active_delta_ms` từ lúc mở web (gồm cả menu/lobby), **không cộng** thời gian tab bị ẩn (`document.visibilityState === 'hidden'`) và **không cộng** thời gian treo sau ngưỡng nghỉ `ANALYTICS_IDLE_THRESHOLD_MS` (mặc định `120s`). Giới hạn trần bởi thời gian thực `close_ts - first_ts`.
2. **CCU theo phút & Peak CCU (2 đường):**
   - Gom theo từng phút (`floor(ts / 60000)`), hiển thị theo `GMT+7`.
   - **Khử trùng lặp đa tab:** Gom theo `anon_id` trong mỗi phút — 1 trình duyệt mở 3 tab chỉ tính là **1** người đang hoạt động trong game (`activeInGame`), và nếu có ít nhất 1 tab đang trong trận thì tính là **1** người đang trong trận (`activeInMatch`).
   - Vì game chưa có tài khoản đăng nhập, Dashboard gắn nhãn chính xác: **CCU ước tính theo trình duyệt ẩn danh**.

### B. Trận đấu
1. **Thời lượng trận:**
   $$\text{duration\_ms} = \max(0,\ \text{effective\_end\_ts} - \text{first\_valid\_serve\_ts})$$
   - Không tính thời gian chờ ở lobby/màn `VS`/`ROUND 1` trước cú giao cầu hợp lệ đầu tiên.
   - Không tính trận đang diễn ra (`in_progress`) và **không trộn chế độ Luyện tập** vào trung bình trận đấu.
   - Tách 3 nhóm kết thúc:
     - `completed` (Hoàn thành trận `over`)
     - `quit_active` (Thoát chủ động / rời phòng / về menu)
     - `disconnect_timeout` (Mất kết nối quá hạn: dùng `last_activity_ts` làm `effective_end_ts`, **không cộng thời gian chờ grace timeout 15s / session timeout**, và đánh dấu `duration_estimated = true`).
2. **Số trận / lượt theo chế độ:**
   - **Online:** Server làm chuẩn theo `match_id` duy nhất → **2 người chơi chung 1 phòng chỉ tính 1 trận** (khi đã có cú giao cầu đầu tiên). Rớt mạng rồi `rejoin_room` thành công trong 15s vẫn giữ nguyên 1 trận đó.
   - **Đấu Bot:** Chỉ tính khi đã có `first_valid_serve`.
   - **Luyện tập:** Tính riêng theo số lượt tập (`trainingRuns`).

### C. Điểm nghẽn & Phễu
- **Phễu Online (6 bước, theo tập `anon_id` tuần tự):** `Mở web` → `Game sẵn sàng` → `Chọn Online` → `Vào phòng thành công` → `Giao cầu đầu tiên` → `Kết thúc trận`.
- **Phễu Bot & Luyện tập (5 bước):** Bỏ bước phòng (`Mở web` → `Game sẵn sàng` → `Chọn chế độ` → `Giao cầu / Bắt đầu tập` → `Kết thúc`).
- **Chỉ số phụ trợ:** Thời gian tải game (`Avg / P50 / P95`), thời gian phản hồi vào phòng & chờ đủ 2 người vào trận (`Avg / P95`), bảng lỗi vào phòng theo đúng mã lỗi server/WS ghi nhận (`room_not_found`, `room_full`, `session_expired`, `already_in_room`, `ws_connect_failed` — **không suy diễn**), tỷ lệ thoát trong `<= 60s` đầu, tỷ lệ mất kết nối & số lần reconnect thành công.
- **Trạng thái rỗng:** Khi bộ lọc có `0` sự kiện, hiển thị thông báo rõ ràng, **không bao giờ sinh số demo giả**.

---

## 4. Danh sách nguồn dữ liệu thật vs. Phần chưa có nguồn

| Hạng mục | Trạng thái nguồn dữ liệu |
|---|---|
| Mở web, thời gian tải game (`load_ms`), chọn mode, heartbeat, active time, multi-tab dedup | **Nguồn thật 100%** (`dist/analytics-client.mjs` + `dist/initial-loading.mjs`) |
| Tạo/vào phòng, lỗi vào phòng, thời gian chờ phòng, `match_id` chung 2 người, giao cầu đầu, kết thúc trận Online, rớt mạng & reconnect 15s | **Nguồn thật 100% từ Server** (`server.mjs` + `analytics-admin.mjs`) |
| Trận Đấu Bot & Lượt Luyện tập (bắt đầu đánh, hoàn thành, thoát chủ động, treo quá hạn) | **Nguồn thật 100% từ Client + Timeout Aggregator** (`dist/game.mjs` + `analytics-store.mjs`) |
| Định danh người chơi xuyên thiết bị / xuyên trình duyệt (CCU theo tài khoản thật) | **Chưa có** (game chưa có đăng nhập tài khoản → đang hiển thị đúng là *CCU ước tính theo trình duyệt*) |
| Lý do rớt mạng tầng ISP / lỗi trình duyệt xảy ra trước khi tải được JS đầu tiên | **Chưa có** (chỉ ghi nhận các lỗi đã tới JS/WebSocket; không suy diễn lý do ngoài phạm vi ghi nhận) |

---

## 5. Bảo mật, Cấu hình Bật/Tắt, Chạy Test & Rollback

### Biến môi trường
- `ANALYTICS_ENABLED`: `true` (mặc định) hoặc `false` / `0` để tắt hoàn toàn việc ghi sự kiện mà không cần sửa code.
- `ANALYTICS_ADMIN_TOKEN`: **Bắt buộc** để mở `/admin/analytics`, `/api/analytics/summary`, `/api/analytics/status`. Nếu chưa đặt, API trả `503` (fail-closed). So khớp bằng `crypto.timingSafeEqual`, phiên đăng nhập dùng cookie `HttpOnly; SameSite=Strict` (hoặc header `Authorization: Bearer <token>`).
- `ANALYTICS_ENV`: Mặc định `stg-pc` trên STG-PC và `stg-mobile` trên STG-MOBILE.
- `ANALYTICS_IDLE_THRESHOLD_MS` (mặc định `120000`), `ANALYTICS_SESSION_TIMEOUT_MS` (mặc định `180000`), `ANALYTICS_RATE_LIMIT_PER_MIN` (mặc định `120` req/phút/IP).

### Các file thêm mới / chỉnh sửa
- Thêm mới: `analytics-store.mjs`, `analytics-admin.mjs`, `dist/analytics-client.mjs`, `test-analytics.mjs`, `ANALYTICS-V1.md`.
- Chỉnh sửa nhẹ (không đổi gameplay hay HUD): `server.mjs`, `dist/initial-loading.mjs`, `dist/game.mjs`.

### Lệnh kiểm thử
```bash
node test-analytics.mjs
npm test
npm run test:tutorial
npm run test:loading
```

### Rollback
- Tắt nóng tức thì không cần deploy lại code: đặt `ANALYTICS_ENABLED=false` trên Render Dashboard.
- Rollback Git: `git revert <commit_sha>` trên nhánh Staging tương ứng (hoàn toàn độc lập, không có migration phá vỡ game).

---

## 6. Bảng chỉ số AI — Lưu trực tiếp lên Server & Đồng bộ lên Product (`AI-CONFIG-001`)

### Kiến trúc & Luồng hoạt động
- **UI trong Game (Staging PC & Staging Mobile):**
  - Mở qua nút **Cân chỉnh AI** (`#botTuning` ở sảnh Đấu máy) **hoặc** tab **AI Bot** mới trong **GD Hub** (`#gdHub` trên thanh header).
  - Cho phép chuyển trực tiếp 3 tab **Dễ / Thường / Khó** ngay trong cùng một hộp thoại, giữ nháp đồng thời cả 3 cấp độ.
  - Bốn nút thao tác: `Khôi phục mặc định`, `Lưu máy này` (localStorage), **`💾 Lưu lên Server`** (`PUT /api/ai-config`) và **`🚀 Đồng bộ lên Product`** (`POST /api/ai-config/sync-product`, có bước bấm xác nhận 2 lần tránh bấm nhầm).
- **API & Lưu trữ (`ai-config-service.mjs`):**
  - `GET /api/ai-config`: Trả về bộ chỉ số `{ easy, normal, hard }` hiện hành của server; mọi client tự tải khi khởi động để áp dụng cho các trận `Đấu Bot`.
  - `PUT /api/ai-config`: Kiểm tra và kẹp (clamp) toàn bộ 11 chỉ số theo `AI_LIMITS` trong `dist/engine.mjs`, bảo vệ bằng `AI_CONFIG_ADMIN_TOKEN || ANALYTICS_ADMIN_TOKEN` (hoặc cookie phiên Admin). Lưu vào RAM + kho bền vững (`Supabase` / `Neon` bảng `sl_runtime_config` hoặc file JSON local khi không chạy trên ổ tạm Render).
  - `POST /api/ai-config/sync-product`: Đẩy bộ chỉ số AI đã kiểm duyệt từ Staging thẳng sang Product qua 1 hoặc nhiều kênh được cấu hình:
    1. **DB bền vững dùng chung (`Supabase` / `Neon`):** Ghi thẳng bản ghi `config_key = 'ai_profiles:prod'`.
    2. **HTTP Push trực tiếp sang Product (`PRODUCT_SYNC_URL` + `PRODUCT_ADMIN_TOKEN`):** Gọi `PUT <PRODUCT_SYNC_URL>/api/ai-config` (cần Product cũng đã cập nhật `ai-config-service.mjs`).
    3. **GitHub Branch Commit (`GITHUB_SYNC_TOKEN`, mặc định nhánh `main`):** Cập nhật trực tiếp `dist/ai-profiles.json` qua GitHub REST API.
- **Kiểm thử:** `node test-ai-config.mjs` (kiểm tra lưu server, clamp `AI_LIMITS`, chặn `401` khi thiếu token, và đồng bộ thực tế giữa 2 server Staging → Product).

