# Yêu cầu nghiệp vụ và trạng thái xác nhận

**Ký hiệu:** Xác định = luồng hoặc dữ liệu có trong source; Thiết kế đích = cấu trúc để triển khai backend tương ứng; Cần xác nhận = chính sách chưa có trong source. Thiết kế không tạo dữ liệu kinh doanh.

## Account và quyền

- Xác định: customer đăng ký/đăng nhập, hồ sơ, cài đặt; admin đăng nhập/profile, xem và quản lý theo màn hình.
- Thiết kế đích: một `accounts` dùng hash mật khẩu; vai trò N–N; profile khách hoặc nhân viên; tùy chọn tài khoản. Session/JWT/token nằm ở tầng auth, chưa tạo bảng refresh token khi cơ chế chưa chọn.
- Cần xác nhận: tập role/quyền chi tiết, đăng nhập SSO, xác minh email, quy trình reset mật khẩu và chính sách xóa/ẩn danh.

## Lưu trú

- Xác định: chín loại lưu trú trong Public Rooms/Reserve; yêu cầu arrival, departure, loại phòng, số khách và số phòng; Admin quản lý phòng vật lý và tình trạng.
- Thiết kế đích: loại phòng → phòng; booking → nhiều dòng phòng; có thể phân phòng sau; block phòng theo khoảng ngày; giá theo hiệu lực khi được phê duyệt.
- Cần xác nhận: đặt chỗ tức thời hay yêu cầu chờ xác nhận, số phòng tối đa, chính sách capacity, check-in/out, giữ phòng và huỷ.

## Golf

- Xác định: sáu sân theo `golfData.js`; số người 1–8, ba add-on; course detail có thông tin, layout/gallery/facilities khi có; Academy là luồng riêng.
- Thiết kế đích: course, holes, gallery, facilities/report, tee time, booking, người chơi, add-on, Academy program/request. `tee_time_id` NULL khi chỉ gửi yêu cầu.
- Cần xác nhận: lịch tee time thật, capacity, đặt sân vs yêu cầu, chính sách giá theo ngày/giờ, giá add-on, danh tính từng người chơi, course condition workflow.

## Wellness, ẩm thực, giải trí, Academy

- Xác định: liệu trình và lịch mong muốn; Dining khu/bàn/số khách/dịp; trải nghiệm sailing/tasting; Academy chương trình/trình độ/hình thức/số người.
- Thiết kế đích: danh mục + booking/request riêng; gán room/therapist, bàn/server, instructor sau khi xác nhận; giữ lịch sử trạng thái.
- Cần xác nhận: slot thực và tránh trùng, giá/chính sách từng dịch vụ, nhiều liệu trình trong một lần đặt, giới hạn người và quy trình xác nhận.

## Loyalty, tài chính, kho và hỗ trợ

- Xác định: màn hình hạng thành viên, điểm, ưu đãi; tài chính thu/chi, inventory, analytics, liên hệ, ticket, notifications.
- Thiết kế đích: membership history và sổ điểm; benefit/tier link; offer/redemption; invoice/lines/payment theo nguồn booking; expense; stock movement; inquiry; ticket/message; notification/audit. Không lưu số dư/KPI trùng với dữ liệu gốc.
- Cần xác nhận: quy tắc tích/đổi điểm, điều kiện ưu đãi, hóa đơn cho nhiều dịch vụ hay một dịch vụ, thuế/hoàn tiền/đơn vị tiền, định giá hàng tồn, xử lý inquiry, chính sách retention.

## Quy tắc thực thi khi tích hợp backend

1. Người đã xác thực phải có quyền với profile/booking; admin phải được kiểm tra role ở server.
2. Khi tạo booking, lưu snapshot contact được nhập vào `booking_contacts`; profile có thể đổi sau này.
3. Không xác nhận booking hoặc phát hành hóa đơn nếu chưa có giá/slot/nguồn lực đã cấu hình.
4. Chuyển trạng thái booking ghi `booking_status_events`; thay đổi quản trị quan trọng ghi `audit_events`.
5. Chống trùng phòng, tee time, spa room/therapist, dining table và instructor bằng transaction có khóa phù hợp; ràng buộc cục bộ trong SQL chưa bảo đảm toàn bộ.
6. Invoice, invoice lines và payment phải cùng currency; tổng tiền và thanh toán phải được đối chiếu. Không lưu số thẻ hay bí mật cổng thanh toán.
7. Nội dung public tĩnh, filter, chart, UI animation và dữ liệu trong form chưa gửi không yêu cầu bảng. CMS và RAG là phạm vi đề xuất, chưa xác định.
