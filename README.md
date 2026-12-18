# FRANCI.T Hills Golf & Resort

Hệ thống quản lý dịch vụ khu nghỉ dưỡng phức hợp kết hợp sân Golf, Học viện Golf, Chăm sóc sức khỏe & Spa, Ẩm thực, Trải nghiệm du thuyền, Tài chính – Hóa đơn, Chương trình Thành viên (Loyalty) và Trợ lý ảo **AI Concierge (Cáo Fini)**.

---

## Mục lục

- [Tổng quan kiến trúc](#tổng-quan-kiến-trúc)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Tính năng chính](#tính-năng-chính)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Hướng dẫn cài đặt và chạy cục bộ](#hướng-dẫn-cài-đặt-và-chạy-cục-bộ)
- [Kiểm tra chất lượng và Kiểm thử](#kiểm-tra-chất-lượng-và-kiểm-thử)
- [Lưu ý bảo mật trước khi push GitHub](#lưu-ý-bảo-mật-trước-khi-push-github)

---

## Tổng quan kiến trúc

Hệ thống được xây dựng theo kiến trúc ứng dụng Web 3 tầng kết hợp tích hợp dịch vụ AI phía máy chủ:

1. **Tầng Trình diễn (Frontend SPA):** React 19 + React Router 7 + Tailwind CSS v4 (Vite 8), chia thành 3 phân khu độc lập (`Public Website`, `Cổng Khách hàng /account/*`, `Hệ thống Quản trị /admin/*`), hỗ trợ song ngữ Việt – Anh và thiết kế đáp ứng cho cả **Desktop** lẫn **Mobile**.
2. **Tầng Xử lý Nghiệp vụ (Backend RESTful API):** Node.js + Express 5 (`backend/server.js`), xử lý xác thực JWT qua Cookie `HttpOnly`, cổng mã PIN 6 chữ số cho quản trị, giao dịch MySQL `SELECT ... FOR UPDATE` chống đặt trùng, tiến trình nền tự động giải phóng buồng phòng và làm cầu nối an toàn tới Google Gemini REST API.
3. **Tầng Lưu trữ (Database):** MySQL 8.0+ (Engine `InnoDB`, bảng mã `utf8mb4`), cơ sở dữ liệu `francit_hills` gồm **73 bảng** bao phủ toàn bộ 7 miền nghiệp vụ.

---

## Công nghệ sử dụng

| Thành phần | Công nghệ / Thư viện | Phiên bản | Vai trò |
| --- | --- | --- | --- |
| **Frontend** | React & React DOM | `19.2.8` | Xây dựng giao diện SPA theo thành phần |
| **Định tuyến** | React Router DOM | `7.18.2` | Phân luồng Public, `/account/*` và `/admin/*` |
| **Giao diện** | Tailwind CSS | `4.3.3` | Thiết kế đáp ứng Desktop & Mobile (`< 768px`) |
| **Build Tool** | Vite | `8.2.2` | Máy chủ phát triển (`5173`), proxy `/api` về cổng `5000` |
| **Backend** | Node.js & Express | `Express ^5.3.0` | RESTful API, phân quyền RBAC và nghiệp vụ giao dịch |
| **Cơ sở dữ liệu** | MySQL 8.0+ & `mysql2` | `mysql2 ^3.24.6` | Lưu trữ quan hệ, Connection Pool và Transaction |
| **Bảo mật** | `bcrypt` & `jsonwebtoken` | `^6.0.0` / `^9.0.3` | Băm mật khẩu (cost 12), xác thực Cookie `HttpOnly` |
| **Email** | `nodemailer` | `^10.6.3` | Gửi email khôi phục mật khẩu & kích hoạt nhân sự |
| **AI Concierge** | Google Gemini REST API | `v1beta` | Trợ lý ảo Cáo Fini (`gemini-3.5-flash-lite`) |
| **Chất lượng mã** | Oxlint & `node:test` | `1.79.0` / built-in | Kiểm tra tĩnh mã nguồn, Unit Test & Integration Test |

---

## Tính năng chính

### 1. Website Công khai (`/`)
- Giới thiệu tổng quan khu nghỉ dưỡng và 6 mảng dịch vụ: **Lưu trú (`/rooms`)**, **Sân Golf (`/golf`)**, **Học viện Golf**, **Chăm sóc sức khỏe & Spa (`/wellness`)**, **Ẩm thực** và **Trải nghiệm du thuyền**.
- Thanh đặt chỗ nhanh `HeroBookingBar` kiểm tra phòng trống thực tế theo ngày.
- Biểu mẫu liên hệ (`/inquire`) và tìm kiếm dịch vụ đa danh mục.
- Chuyển đổi tức thì **Tiếng Việt / Tiếng Anh** qua `LanguageContext` (`src/i18n/uiTranslations.js`).

### 2. Cổng Khách hàng (`/account/*`)
- Đăng ký, đăng nhập, cập nhật hồ sơ, đổi mật khẩu và khôi phục mật khẩu qua email token.
- Đặt 6 nhóm dịch vụ hợp nhất tại `/reserve` (hỗ trợ chọn phòng ưu tiên, khung giờ tee-time, phụ kiện Golf, bàn ăn, suất du thuyền `Sunset Sailing`).
- Theo dõi lịch sử đặt chỗ, chi tiết hóa đơn, hạng thẻ thành viên, điểm thưởng **Loyalty** và ưu đãi **5%** cho lần đến kế tiếp khi kỳ trước chi tiêu đạt từ **500,00 USD**.
- Hệ thống thông báo gắn chuông góc trên bên phải, đồng bộ với tùy chọn bật/tắt trong `/account/settings`.

### 3. Hệ thống Quản trị & Vận hành (`/admin/*`)
- **Bảo mật 2 lớp:** Đăng nhập tài khoản nhân sự + cổng mã PIN 6 chữ số (tự khóa sau 5 lần nhập sai trong 15 phút và tự khóa khi rời phân khu quản trị).
- **Lưu trú & Buồng phòng (`/admin/hotel`, `/admin/reservations`):** Gán phòng vật lý, check-in/check-out; tự động chuyển `housekeeping_status = 'cleaning'` trong **45 phút** và tự động giải phóng về `ready` qua tiến trình nền 15 giây (`backend/housekeeping.js`).
- **Sân Golf & Học viện Golf (`/admin/golf`, `/admin/academy`):** Quản lý tee-time hàng loạt (1–8 người/lượt), điều hành vòng chơi (`check_in → start → complete | no_show` sau 30 phút); tự động điều phối giảng viên rảnh ít tải nhất trong khung `07:00–20:00` (tối đa `480 phút/ngày`).
- **Wellness, Ẩm thực, Du thuyền & Kho (`/admin/wellness`, `/admin/dining`, `/admin/experiences`, `/admin/inventory`):** Quản lý phòng trị liệu, KTV, bàn ăn (khung `17:00–20:00`, thời lượng `120 phút`, tối đa `4` bàn/nhân viên), suất du thuyền `sailing_daily_slots` và tự động trừ tồn kho vật phẩm trong cùng giao dịch đặt chỗ.
- **Tài chính, Hóa đơn & Xuất Folio (`/admin/finance`):**
  - Tính toán tiền tệ theo số nguyên **cent** (tránh sai số dấu phẩy động): tự động áp dụng ưu đãi `5%`, phí phục vụ `5%`, thuế VAT `8%`.
  - Ghi nhận thanh toán, tự động cộng điểm Loyalty theo hàm `floor` và nâng hạng thẻ thành viên.
  - **In phiếu Folio khổ A4** qua `iframe` ẩn kèm **mộc tròn đỏ SVG** của khu nghỉ dưỡng, xuất biên lai `.txt` và xuất toàn bộ sổ hóa đơn lịch sử ra `.csv` chuẩn UTF-8 BOM (tương thích Excel / Google Sheets, có lọc chống *CSV Formula Injection*).

### 4. Trợ lý ảo AI Concierge ("Cáo Fini")
- Widget nổi (`src/components/AiConcierge.jsx`) có thể kéo thả, hỗ trợ bàn phím ảo iOS (`window.visualViewport`), gửi tin lạc quan và hoạt ảnh đang soạn tin.
- Máy chủ (`backend/aiConcierge.js`, `backend/aiBusinessTools.js`) tích hợp **Function Calling một vòng** với 3 công cụ chỉ-đọc:
  - `check_room_availability` (kiểm tra phòng trống thực tế)
  - `check_golf_tee_times` (kiểm tra giờ phát bóng còn chỗ)
  - `get_my_reservations` (xem tối đa 12 đặt chỗ gần nhất của chính khách đã đăng nhập)
- Nhận diện khách ẩn danh bằng cookie băm `SHA-256`, giới hạn tần suất (`12 req/phút/IP`, `6 req/phút/user`, `3 req/phút/guest-contact`), kho tri thức qua phê duyệt (`draft → approved → archived`) và cơ chế dự phòng chuyển nhân viên (`needs_staff`) tại `/admin/ai`.

---

## Cấu trúc thư mục

```text
FRANCI-T-HILLS-GOLF-AND-RESORT/
├── backend/                   # Máy chủ Express 5, REST API, AI Concierge, migrations & tests
│   ├── config/                # Cấu hình kết nối MySQL Pool (db.js)
│   ├── tests/                 # Kiểm thử tích hợp Backend (CSDL tạm cô lập)
│   ├── aiConcierge.js         # Điều phối hội thoại Gemini REST & fallback nhân viên
│   ├── aiBusinessTools.js     # 3 công cụ truy vấn nghiệp vụ chỉ-đọc cho AI
│   ├── housekeeping.js        # Tiến trình nền giải phóng buồng phòng sau 45 phút
│   ├── loyaltyEngine.js       # Tính điểm thưởng & nâng hạng thành viên tự động
│   ├── visitRewards.js        # Kiểm tra điều kiện ưu đãi 5% (mốc 500 USD)
│   ├── migrate*.js            # 20 tập lệnh di trú lược đồ CSDL lũy đẳng
│   ├── .env.example           # Mẫu biến môi trường (KHÔNG chứa giá trị bí mật)
│   └── server.js              # Điểm khởi chạy máy chủ Backend (cổng 5000)
├── docs/
│   ├── database-design/       # Lược đồ khởi tạo database.sql (71 bảng gốc)
│   └── report-preparation/    # Bộ script xuất báo cáo Đồ án cơ sở 2 & sơ đồ Mermaid
├── scripts/
│   └── dev.mjs                # Khởi chạy đồng thời Backend (5000) & Frontend Vite (5173)
├── src/
│   ├── admin/                 # Thành phần dùng chung khu vực Quản trị (Layout, Sidebar, Folio)
│   ├── components/            # Thành phần dùng chung (Navbar, HeroBookingBar, AiConcierge...)
│   ├── context/               # AuthContext, AdminAuthContext, LanguageContext
│   ├── i18n/                  # Từ điển song ngữ Việt – Anh (uiTranslations.js)
│   ├── pages/                 # 43 trang giao diện (Public, /account/*, /admin/*)
│   └── index.css              # Tailwind CSS v4, hiệu ứng kính mờ & tinh chỉnh Mobile
├── tests/                     # Kiểm thử đơn vị logic nghiệp vụ Frontend (node:test)
├── .gitignore                 # Quy tắc loại trừ .env, khóa bí mật và tệp cục bộ
└── package.json               # Khai báo script dev, build, lint
```

---

## Cơ sở dữ liệu

Cơ sở dữ liệu MySQL `francit_hills` gồm **73 bảng** (`71` bảng định nghĩa trong `docs/database-design/database.sql` + `2` bảng bổ sung qua JS là `sailing_daily_slots` từ `backend/migrateSailingSlots.js` và `inquiry_replies` từ `backend/adminGuestRelations.js`):

- **Tài khoản, Xác thực & Nhân sự (10 bảng):** `accounts`, `roles`, `account_roles`, `customer_profiles`, `staff_profiles`, `admin_pin_security`, `admin_gate_sessions`, `staff_invitations`, `account_password_resets`, `account_preferences`.
- **Danh mục, Bảng giá, Lịch & Kho (24 bảng):** `room_types`, `rooms`, `room_blocks`, `room_rates`, `golf_courses`, `tee_times`, `golf_addons`, `golf_facilities`, `golf_course_holes`, `golf_course_gallery`, `golf_condition_reports`, `golf_rates`, `wellness_services`, `wellness_rooms`, `wellness_activities`, `wellness_rates`, `dining_areas`, `dining_tables`, `leisure_experiences`, `sailing_daily_slots`, `academy_programs`, `inventory_locations`, `inventory_items`, `inventory_movements`.
- **Đặt chỗ, Vận hành & Ca làm việc (14 bảng):** `stay_bookings`, `stay_booking_rooms`, `golf_bookings`, `golf_booking_players`, `golf_booking_addons`, `wellness_bookings`, `dining_bookings`, `leisure_bookings`, `academy_requests`, `booking_contacts`, `booking_inventory_items`, `therapist_availability`, `instructor_availability`, `staff_shifts`.
- **Tài chính, Hóa đơn, Thành viên & Ưu đãi (12 bảng):** `membership_tiers`, `memberships`, `membership_benefits`, `tier_benefits`, `point_transactions`, `resort_visits`, `offers`, `offer_redemptions`, `invoices`, `invoice_lines`, `payments`, `expenses`.
- **Thông báo, Liên hệ & Hỗ trợ (5 bảng):** `notifications`, `inquiries`, `inquiry_replies`, `support_tickets`, `support_messages`.
- **Trợ lý AI Concierge (4 bảng):** `ai_conversations`, `ai_messages`, `ai_guest_contacts`, `ai_knowledge`.
- **Cấu hình & Kiểm toán (4 bảng):** `property_settings`, `system_settings`, `booking_status_events`, `audit_events`.

---

## Hướng dẫn cài đặt và chạy cục bộ

### 1. Yêu cầu môi trường
- **Node.js** `v20+` (hỗ trợ ES Modules và `node:test`)
- **MySQL** `8.0.16+`

### 2. Cài đặt phụ thuộc
Cài đặt gói thư viện ở cả thư mục gốc và thư mục `backend/`:

```bash
npm install
cd backend && npm install && cd ..
```

### 3. Cấu hình biến môi trường
Sao chép tệp mẫu `backend/.env.example` thành `backend/.env` và điền thông tin cục bộ của bạn:

```bash
cp backend/.env.example backend/.env
```

Các biến cấu hình chính trong `backend/.env`:
- `PORT=5000`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=francit_hills`
- `JWT_SECRET`, `JWT_EXPIRES_IN=1d`
- `PUBLIC_APP_ORIGIN` (tùy chọn cho liên kết email)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` (cấu hình gửi mail nếu dùng)
- `GEMINI_API_KEY`, `GEMINI_MODEL` (khóa API cho Trợ lý ảo Cáo Fini; nếu để trống, hệ thống tự động chuyển sang chế độ fallback báo nhân viên)

### 4. Khởi tạo cơ sở dữ liệu & tài khoản Quản trị đầu tiên
1. Bật MySQL và nạp tệp `docs/database-design/database.sql` vào database mới (lưu ý **không** chạy đè `database.sql` lên database đã có dữ liệu vận hành).
2. Chạy các script di trú/nạp danh mục cần thiết trong `backend/` (nếu khởi tạo mới).
3. Tạo tài khoản Admin đầu tiên trên máy Windows PowerShell:

```powershell
powershell -File backend/setup-admin.ps1
```

### 5. Khởi chạy hệ thống
Tại thư mục gốc dự án, chạy lệnh:

```bash
npm run dev
```

Lệnh trên khởi động Backend tại `http://127.0.0.1:5000` và Vite Dev Server tại `http://localhost:5173` (mở lắng nghe mạng LAN để có thể kiểm thử trực tiếp trên điện thoại cùng Wi-Fi thông qua `http://<LAN-IP>:5173`).

---

## Kiểm tra chất lượng và Kiểm thử

- **Build sản phẩm (Production Build):**
  ```bash
  npm run build
  ```
- **Kiểm tra tĩnh mã nguồn (Linter):**
  ```bash
  npm run lint
  ```
- **Chạy Unit Test phía Frontend (không phụ thuộc CSDL):**
  ```bash
  node --test tests/*.test.mjs
  ```
- **Chạy Integration Test phía Backend** *(yêu cầu quyền `CREATE/DROP DATABASE` trên MySQL, tự tạo và tự xóa CSDL tạm)*:
  ```bash
  cd backend
  node --test tests/customerAuth.test.mjs tests/adminOnBehalf.test.mjs tests/aiConcierge.test.mjs
  ```

---

## Lưu ý bảo mật trước khi push GitHub

- Tệp `.gitignore` đã được cấu hình để bỏ qua `.env`, `.env.*`, `*.key`, `*.pem`, `node_modules/`, `dist/`, `*.sql.gz`, `*.bak`, `backups/` và `uploads/`.
- **Tuyệt đối không** gỡ bỏ quy tắc `.env` khỏi `.gitignore` hoặc đẩy `backend/.env`, mật khẩu MySQL, `JWT_SECRET`, `SMTP_PASSWORD` hay `GEMINI_API_KEY` lên kho mã nguồn công khai.
- Trước khi `git commit` và `git push`, hãy kiểm tra bằng `git status` để chắc chắn không có tệp cấu hình nhạy cảm nào xuất hiện trong danh sách chuẩn bị commit.
