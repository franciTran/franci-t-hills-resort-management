# Tiến trình đồng bộ ngôn ngữ — 06/12/2026

Người dùng yêu cầu dừng tại đây và tiếp tục vào ngày mai. **Chưa hoàn tất việc dịch toàn bộ project.**

## Đã làm

- Gộp trạng thái ngôn ngữ Public, Customer và Admin vào `LanguageContext`, lưu tại `franci-language`; đọc và xóa khóa cũ `franci-customer-language` để giữ lựa chọn của người dùng khi nâng cấp.
- Thêm một nút VI/EN cố định ở cấp `App`, hiện trên mọi route; bỏ bộ chọn ngôn ngữ riêng trong `CustomerSettings`.
- Thêm `Translate` và `uiTranslations` cho nhiều nhãn giao diện tĩnh của Public/Admin, cùng script `scripts/localizeStaticText.mjs` để bọc các text node đã có bản dịch. Script đã được sửa để chạy lại không tạo `<Translate>` lồng nhau; lần chạy cuối không tạo thay đổi.
- Dịch tiêu đề và phụ đề `AdminLayout`, nhãn bảng `AdminDataTable`; cập nhật các trang Rooms, Golf, GolfCourseDetail, Wellness, Reserve, Home, CustomerLogin, CustomerRegister, CustomerHotel và CustomerWellness ở những đoạn đã xử lý.
- Với danh mục có `nameVI`/`descriptionVI`, ưu tiên trường tiếng Việt khi chọn VI ở các chỗ đã sửa. Trang Wellness công khai đã dịch mô tả năm trải nghiệm, nhãn và thời lượng.
- Chuyển nút Admin Access ở Home sang góc trái dưới để không đè lên nút VI/EN góc phải dưới.

## Kiểm tra đã chạy

- `npm run build` thành công sau khi hoàn thiện Wellness và Reserve, trước các sửa đổi cuối ở CustomerLogin, CustomerRegister, Home và CustomerHotel.
- `npm run lint` thành công với các cảnh báo cũ về React effect/Fast Refresh; cảnh báo key trùng và biến không dùng đã được xử lý sau đó nhưng **chưa chạy lại lint**.
- Chưa kiểm thử bằng browser và chưa chạy test suite sau các sửa đổi ngôn ngữ.

## Việc tiếp theo

1. Chạy `npm run build`, `npm run lint` và test suite; xử lý lỗi nếu có.
2. Kiểm tra giao diện thực tế khi đổi VI/EN ở Public, Customer, Admin, sau điều hướng và tải lại trang; chú ý nút nổi trên mobile.
3. Hoàn thiện những đoạn tiếng Anh còn lại, nhất là `Inquire.jsx`, các đoạn dài ở `Golf.jsx`, các nhãn/placeholder và thông báo ở `Reserve.jsx`, `AdminLogin.jsx`, `PasswordRecovery.jsx`, các trang quản trị và pháp lý.
4. Rà soát Customer pages để mọi dữ liệu danh mục ưu tiên `nameVI`/`descriptionVI` khi chọn VI; kiểm tra cụ thể phần chi tiết phòng ở `CustomerHotel.jsx`.
5. Kiểm tra `uiTranslations.js` không có khóa trùng, bản dịch đúng ngữ cảnh, và không thay đổi giá trị kỹ thuật gửi API (chỉ dịch nhãn hiển thị).

Không chạy seed, migration hoặc thay đổi CSDL cho việc đồng bộ giao diện này.

## Tiếp tục ngày 07/12/2026

- Đã kiểm tra trang chủ bằng Chrome: bộ chọn VI/EN hiện trên giao diện, nội dung chính và điều hướng trang chủ hiển thị tiếng Việt khi chọn VI.
- Đã dịch thêm nhãn động và thông báo ở Public Inquire, Admin Login, Password Recovery, các trang pháp lý, Admin Resource Editor, Admin Dashboard, Analytics, Staff, Golf, Hotel, Wellness, Dining, Academy, Reservations, Settings, Staff Activation. Các giá trị kỹ thuật gửi API không đổi.
- Đã bổ sung bản dịch cho hai đoạn mô tả ở Public Golf và phần giới thiệu Admin Access; dịch thông tin phòng trong Customer Hotel và nhãn hạng phòng Public Rooms khi có `typeVI`.
- Đã loại bỏ các khóa trùng trong `uiTranslations.js`.
- `npm run build` thành công; `npm run lint` thành công với 10 cảnh báo React cũ; 7 bài kiểm thử Golf đạt. Chưa kiểm thử end-to-end các luồng đăng nhập và đặt chỗ.
- Trang `/rooms` trên Chrome vẫn báo danh mục phòng không khả dụng. Mã `Rooms.jsx` còn đầy đủ phần hiển thị 9 hạng phòng và gọi `/api/catalog/rooms`; lỗi tải API khiến danh sách trống, footer dồn lên. Vite proxy `/api` đến backend `localhost:5000`. Đã mở trực tiếp `http://localhost:5000/api/catalog/rooms` trên chính Chrome của người dùng: `ERR_CONNECTION_REFUSED`, xác nhận backend trên máy đang mở web chưa chạy. Chưa kiểm tra được MySQL sau khi backend bật. Không thay bằng danh mục tĩnh. Hệ thống chặn mở PowerShell qua điều khiển máy tính, nên người dùng cần khởi động backend trong terminal VS Code.

### Việc cần làm tiếp

1. Trên máy đang mở Chrome, chạy backend trong terminal VS Code: `cd backend` rồi `npm start`. Xác nhận MySQL đang chạy; mở `http://localhost:5000/api/catalog/rooms` và kiểm tra có trả JSON 9 hạng phòng hay thông báo lỗi. Sau đó tải lại `/rooms`.
2. Kiểm thử chuyển VI/EN và tải lại trang ở Customer và Admin khi backend hoạt động, đặc biệt các danh mục động.
3. Rà tiếp những nội dung CSDL chưa có trường tiếng Việt và các nhãn Admin/Customer còn tiếng Anh, chỉ dịch phần hiển thị.

## Sửa cách khởi động ngày 07/12/2026

- `npm run dev` tại thư mục gốc nay chạy `scripts/dev.mjs`: tự bật backend, kiểm tra `/api/catalog/rooms` trả thành công rồi mới bật Vite; khi tắt terminal sẽ dừng cả hai tiến trình do lệnh này tạo. Nếu backend đã chạy sẵn và API hoạt động thì dùng lại backend đó.
- Vite proxy dùng `127.0.0.1:5000` và `strictPort` để không âm thầm chuyển sang cổng khác. `npm run dev:web` chỉ bật Vite khi cần chạy riêng.
- Đã cập nhật hướng dẫn trong README. `node --check scripts/dev.mjs`, build và lint đạt. Thử `npm run dev` trong môi trường lệnh cách ly cho thấy launcher báo lỗi API rõ ràng và thoát trước khi mở Vite; môi trường này không cho phép kết nối socket cục bộ nên chưa xác nhận được luồng chạy thành công trên máy người dùng.

### Xử lý Vite đã chạy sẵn

- Terminal người dùng xác nhận backend đã chạy và API phòng sẵn sàng, nhưng Vite báo `Port 5173 is already in use`. Nguyên nhân là một phiên Vite cũ còn chiếm cổng; launcher trước đó dừng backend sau khi Vite lỗi, khiến trang `/rooms` mất danh sách phòng.
- `scripts/dev.mjs` nay kiểm tra giao diện của đúng project ở `localhost:5173` hoặc `127.0.0.1:5173`. Nếu đã chạy, lệnh giữ backend và dùng lại giao diện đó; nếu chưa chạy thì mở Vite như trước. README đã cập nhật.
- Đã kiểm tra cú pháp, build, lint và mô phỏng nhánh dùng lại Vite. Chưa xác minh được trên Chrome của máy người dùng vì công cụ không truy cập được phiên Chrome trong lượt này. Sau khi chạy lại `npm run dev`, cần tải lại `/rooms` để xác nhận API và danh sách phòng hiện đúng.

### Tiếp tục đồng bộ Customer ngày 07/12/2026

- Trang Trải nghiệm giải trí nay hiển thị tên, mô tả và danh mục tiếng Việt từ dữ liệu `nameVI`/`descriptionVI` hoặc bản dịch giao diện đã có; trạng thái tải, đơn vị thời lượng và danh sách chọn cũng theo VI/EN. Giá trị tên gốc trong `<option>` và `experienceId` gửi API được giữ nguyên.
- Bổ sung tiêu đề/phụ đề VI của trang Trải nghiệm giải trí và phụ đề trang Ưu đãi trong `CustomerLayout`; dịch nhãn nhóm ưu đãi mà không thay giá trị lọc.
- Build và lint đạt; lint còn các cảnh báo React cũ. Đã kiểm tra bốn khóa dịch tên/mô tả trải nghiệm. Chưa kiểm thử trực tiếp trên Chrome trong lượt này.
- Nội dung ưu đãi do Admin nhập hiện chỉ có `title`/`description` trong CSDL, chưa có trường VI. Khi chưa có nội dung song ngữ, giao diện giữ nguyên văn bản Admin nhập; không tự dịch dữ liệu kinh doanh tùy ý. Đây là khoảng trống cần xử lý khi mở rộng CRUD ưu đãi.
- Trang Golf của khách hàng nay dùng tên/mô tả tiếng Anh nếu bản ghi CSDL chưa có `nameVI`/`descriptionVI`, tránh ô trống khi bật VI. Không thay dữ liệu đặt sân.
- Build sau các sửa đổi đạt, 7/7 bài kiểm thử Golf đạt. Một lần gọi `node --test tests` không chạy được vì Node coi thư mục là module; đã chạy lại bằng ba file test cụ thể và tất cả đạt.
- Tìm kiếm phòng ở Customer Hotel nay tìm cả tên tiếng Việt và chịu được khu vực hoặc trường tùy chọn đang để trống trong CSDL. Build và lint sau sửa đổi đạt; lint còn cảnh báo cũ.
