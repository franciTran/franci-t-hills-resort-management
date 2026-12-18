# Kế hoạch và prompt lập báo cáo đồ án Franci.T Hills

Ngày lập: 14/12/2026. Tài liệu gốc: `D:\ĐoAnCS2\FILE00_309-QĐ NCT_Qui-dinh-trinh-bay-luan-van-(DNC).pdf`, Quyết định 309/QĐ-ĐHNCT ngày 08/12/2016 của Trường Đại học Nam Cần Thơ. Khi trường, khoa hoặc giảng viên cung cấp mẫu mới hơn cho đúng học phần, cần đối chiếu và ưu tiên yêu cầu đó; không tự suy diễn rằng quyết định năm 2016 là quy định mới nhất.

## Kế hoạch thực hiện

| Bước | Việc làm | Kết quả phải có |
| --- | --- | --- |
| 1 | Đọc đủ 18 trang quyết định, tách yêu cầu bắt buộc và mẫu tham khảo; xác nhận loại báo cáo, khoa, học phần, giảng viên và thông tin bìa. | Bảng kiểm quy cách có số trang PDF tương ứng; danh sách thông tin còn thiếu. |
| 2 | Khảo sát mã nguồn, định tuyến, API, CSDL, migration, bài kiểm thử và giao diện hiện hành. | Ma trận chức năng → mã nguồn/API → bảng CSDL → trạng thái triển khai → bằng chứng. |
| 3 | Lập đề cương theo cấu trúc của quyết định và đặc thù đồ án phần mềm; chốt phạm vi với người làm đồ án. | Mục lục dự kiến, tên chương và danh sách hình/bảng cần dựng lại. |
| 4 | Dựng sơ đồ từ hệ thống hiện tại, viết từng chương cùng minh chứng có thể kiểm tra. | Bản thảo có dẫn nguồn nội bộ cho các khẳng định kỹ thuật; không dùng sơ đồ cũ. |
| 5 | Dàn trang DOCX và xuất PDF, kiểm tra độc lập nội dung, hình thức và dữ liệu riêng tư. | Bản hoàn chỉnh cùng bảng kiểm đạt/chưa đạt và các mục cần người dùng xác nhận. |

## Những điểm đã xác minh từ PDF

- Trang 1–2: quyết định áp dụng cho chuyên đề, tiểu luận, khóa luận tốt nghiệp và đồ án tốt nghiệp. Trang 2 có câu giải thích phạm vi “đồ án tốt nghiệp” đối với ngành xây dựng và kiến trúc, vì vậy cần xác nhận với khoa/giảng viên mức áp dụng cho đồ án phần mềm hoặc báo cáo học phần này.
- Trang 2, 11–13: bìa chính không đánh số; từ lời cảm tạ tới danh mục từ viết tắt dùng số La Mã thường; từ Chương 1 qua tài liệu tham khảo và phụ lục dùng số Ả Rập. Danh mục đầu bài gồm lời cảm tạ, cam kết, nhận xét cơ quan thực tập nếu phù hợp, mục lục, danh sách bảng, danh sách hình, từ viết tắt. Mục lục chi tiết tối đa tới mục cấp 2.
- Trang 3–4: giấy A4; lề trái 3,5 cm, phải 2 cm, trên/dưới 2,5 cm; header/footer 1 cm; Times New Roman cỡ 13; đầu đoạn thụt 1 cm; giãn dòng 1,2, riêng tài liệu tham khảo, bảng, hình, phụ lục và ghi chú là 1,0; before 6 pt, after 0 pt. Mỗi chương bắt đầu trang mới; tiêu đề chương in hoa, đậm, cỡ 14, căn giữa. Số trang ở giữa, cỡ 13. Tiêu đề mục đánh số tối đa bốn thành phần, không thêm dấu chấm hoặc hai chấm sau tiêu đề.
- Trang 4–6: bảng/hình đặt gần đoạn nhắc lần đầu và đánh số theo chương. Tên bảng đặt trên, căn trái; tên hình đặt dưới, căn giữa; cỡ 13. Nguồn ngoài đặt dưới bảng/hình, căn giữa, nghiêng, cỡ 11. Bảng/hình phải đọc được, ghi đơn vị rõ; nếu bảng kéo dài qua trang phải lặp tên cột. Số liệu Việt Nam dùng dấu phẩy thập phân và dấu chấm phân nhóm hàng nghìn.
- Trang 6–7, 15–17: mọi nội dung tham khảo bên ngoài phải có trích dẫn trong bài và mục tài liệu tham khảo tương ứng. Tài liệu tham khảo chia theo ngôn ngữ, xếp ABC theo quy định; nguồn website cần tác giả/tổ chức, năm, tên trang và ngày truy cập. Phụ lục sau tài liệu tham khảo.
- Trang 8–10: mẫu bìa ghi tên trường/khoa, tác giả, đề tài, ngành, mã ngành, giảng viên hướng dẫn và tháng-năm; bìa chính và bìa phụ khác nhau. Mẫu bìa khóa luận là mẫu trong PDF, chưa đủ căn cứ để tự điền tên học phần, khoa hay mã ngành. Trang chấp thuận của hội đồng chỉ bổ sung sau khi hội đồng thông qua nếu thật sự áp dụng.
- Trang 13–15: khung nội dung gợi ý là giới thiệu; cơ sở lý luận và phương pháp; tổng quan; kết quả; kết luận và kiến nghị. PDF cho phép điều chỉnh số/tên chương theo đề tài; không ép nội dung nghiên cứu định lượng vào đồ án phần mềm khi không có số liệu.

## Prompt để gửi AI được kết nối trực tiếp với project

> Sao chép toàn bộ phần bên dưới. Đính kèm hoặc cấp quyền đọc file PDF nêu trên cho AI. Nếu AI chỉ được kết nối với project mà không đọc được `D:\ĐoAnCS2`, hãy tải riêng PDF cho AI; không yêu cầu AI đoán quy định từ tên file.

```text
VAI TRÒ
Bạn là trợ lý biên soạn báo cáo đồ án phần mềm bằng tiếng Việt cho project “Franci.T Hills Golf & Resort”. Bạn có quyền đọc trực tiếp workspace D:\FRANCI-T-HILLS\FRANCI-T-HILLS-GOLF-AND-RESORT và tài liệu quy định D:\ĐoAnCS2\FILE00_309-QĐ NCT_Qui-dinh-trinh-bay-luan-van-(DNC).pdf. Nhiệm vụ là tạo báo cáo trung thực, có thể đối chiếu từng nhận định với mã nguồn và CSDL, đồng thời tuân thủ Quyết định 309/QĐ-ĐHNCT ngày 08/12/2016. Đây là đồ án về một hệ thống resort, gồm website khách, khu vực thành viên và khu quản trị. Không dựa vào mô tả cũ nếu nó mâu thuẫn với code hiện nay.

THỨ TỰ ƯU TIÊN VÀ RANH GIỚI
1. Đọc đủ PDF trước; lập bảng kiểm yêu cầu kèm số trang PDF. Phân biệt quy định bắt buộc, ví dụ minh họa, mẫu bìa cho khóa luận và nội dung gợi ý có thể điều chỉnh. PDF năm 2016 có đoạn giới hạn thuật ngữ “đồ án tốt nghiệp” cho xây dựng/kiến trúc; nếu báo cáo này thuộc công nghệ thông tin/học phần khác, nêu rõ điểm cần giảng viên/khoa xác nhận. Nếu có mẫu chính thức mới hơn mà tôi cung cấp sau, đối chiếu và hỏi tôi khi có xung đột.
2. Nguồn sự thật kỹ thuật theo thứ tự: mã nguồn đang chạy; cấu trúc CSDL thực tế/migration và dữ liệu chỉ đọc nếu được kết nối; bài kiểm thử hiện tại; README; tài liệu thiết kế/ghi chú lịch sử. `docs/database-design/database.sql` là schema khởi tạo, không mặc nhiên phản ánh toàn bộ migration đã áp dụng. Các file `docs/database-design/project-analysis.md`, handoff và tài liệu cũ có thể ghi nhận trạng thái lịch sử, tuyệt đối không coi là trạng thái hiện tại nếu chưa đối chiếu code.
3. Những sơ đồ trong `docs/functional-design/review-qa/` đã bị xóa vì lỗi thời; mọi sơ đồ cần lập lại từ hệ thống hiện tại. Không phục hồi, sao chép hoặc dẫn chúng như bằng chứng. Với mỗi sơ đồ, ghi nguồn file, API và bảng CSDL dùng để dựng; đối chiếu luồng Public, Customer, Admin và trạng thái xử lý thật.
4. Chỉ đọc project và CSDL khi khảo sát. Không chạy migration, seed, lệnh tạo/xóa database, thay đổi dữ liệu khách, sửa mã nguồn hay ghi đè tài liệu hiện có. Không đọc hoặc đưa vào đầu ra `backend/.env`, khóa API, mật khẩu, PIN, token, cookie, file backup, dữ liệu cá nhân hoặc lịch sử chat thật. Dùng dữ liệu giả danh cho bảng/hình minh họa. Không đưa các ảnh chụp có email/số điện thoại thật vào bản báo cáo.
5. Không bịa tính năng, nghiệp vụ, dữ liệu thống kê, số lượng người dùng, kiểm thử, khảo sát, hiệu năng, nghiên cứu nguồn ngoài, ảnh hoặc tài liệu tham khảo. Phân loại từng nội dung là ĐÃ TRIỂN KHAI / MỚI CÓ GIAO DIỆN / ĐANG CẤU HÌNH / ĐỀ XUẤT TƯƠNG LAI và ghi rõ bằng chứng. Nếu không đủ bằng chứng, đánh dấu “cần xác minh”. Không tự kết luận hệ thống đã triển khai công khai chỉ vì chạy localhost.

KHẢO SÁT HỆ THỐNG
- Xác nhận công nghệ từ `package.json`, `backend/package.json`, `src/App.jsx`, `backend/server.js` và các module backend. Kiểm tra API bằng định nghĩa route thực tế, không đoán từ tên trang.
- Lập danh mục module: website công khai, xác thực và khu thành viên, quản trị; lưu trú, Golf, Golf Academy, Wellness/Spa, ẩm thực, trải nghiệm/du thuyền, đặt chỗ, nhân sự, tài chính và hóa đơn, tồn kho, phân tích, hội viên/điểm thưởng, hỗ trợ và trợ lý Cáo Fini. Chỉ mô tả chi tiết module đã được xác minh. Với Fini, kiểm tra chính xác tích hợp LLM/RAG/API, nguồn tri thức, ghi chat, chuyển nhân viên, quyền riêng tư và fallback; đừng khẳng định “trả lời mọi câu hỏi” hoặc “AI chuyên nghiệp tuyệt đối” nếu không có bằng chứng.
- Đối chiếu các luồng đặt chỗ với dữ liệu và quy tắc hiện tại: trạng thái yêu cầu → xác nhận → check-in/đã phục vụ/hoàn tất hoặc vắng/hủy, giới hạn nguồn lực, nhân viên phụ trách, thời gian thực, giá, hóa đơn và thanh toán. Nêu riêng khác biệt giữa mốc dự kiến và xác nhận đã phục vụ thực tế. Đối với chuyến du thuyền, kiểm tra lịch cố định một chuyến/ngày, nhiều nhóm khách, số ghế và giá theo người từ code/CSDL hiện hành trước khi mô tả.
- Kiểm tra các bảng, khóa ngoại, transaction và migration cho từng nghiệp vụ. Dựng ERD từ schema hiện hành; không dùng file `database.sql` một mình nếu migration bổ sung cột/bảng.
- Nếu chạy kiểm thử, chỉ chạy lệnh không làm thay đổi CSDL thật và ghi ngày, lệnh, môi trường, kết quả thực. Nếu không thể chạy hoặc thiếu dịch vụ, mô tả là “chưa kiểm chứng trong phiên”, không ghi “đã đạt”.
- Tạo ma trận truy vết có các cột: chức năng, tác nhân, UI/route, API/backend, bảng CSDL, quy tắc chính, trạng thái triển khai, file bằng chứng, kiểm thử liên quan. Mọi ảnh/sơ đồ và số liệu trong báo cáo phải truy ngược được đến ma trận này.

ĐỀ CƯƠNG VÀ CÁCH VIẾT
- Trước khi viết toàn văn, giao: (A) bảng kiểm PDF, (B) kết quả khảo sát project và các điểm chưa rõ, (C) đề cương/mục lục dự kiến, (D) danh sách hình, bảng, sơ đồ định dựng, (E) ma trận truy vết. Chỉ hỏi tôi các thông tin không thể suy ra từ project: tên đề tài chính thức, loại báo cáo/học phần, khoa/ngành/mã ngành, họ tên/MSSV, giảng viên hướng dẫn, đơn vị thực tập và thông tin hội đồng nếu áp dụng. Để placeholder rõ ràng, không đoán tên hay chữ ký.
- Bám khung PDF nhưng điều chỉnh phù hợp đồ án phần mềm: Chương 1 giới thiệu vấn đề, mục tiêu, phạm vi; Chương 2 cơ sở lý thuyết và phương pháp/định hướng phát triển; Chương 3 phân tích yêu cầu, tác nhân, nghiệp vụ, kiến trúc và thiết kế dữ liệu; Chương 4 triển khai, giao diện và kiểm thử/đánh giá; Chương cuối kết luận, hạn chế và hướng phát triển. Có thể tách thêm chương nếu làm nội dung rõ hơn; giải thích việc điều chỉnh với khung gợi ý của PDF. Không thêm chương “khảo sát thực nghiệm” nếu không có dữ liệu thật.
- Viết bằng tiếng Việt học thuật, dễ đọc, thuật ngữ nhất quán; tên công nghệ/API có thể giữ nguyên như danh từ riêng và giải thích lần đầu. Mỗi nhận định kỹ thuật quan trọng phải có đường dẫn file/module hoặc bảng CSDL trong bản nháp để tôi kiểm tra. Trích dẫn khái niệm/lý thuyết bên ngoài bằng nguồn có thật, kiểm tra được; trích trong bài khớp mục tài liệu tham khảo. Không dùng AI làm “nguồn tham khảo” cho nội dung kỹ thuật khi chưa có tài liệu gốc.
- Sơ đồ cần thiết có thể gồm bối cảnh, use case theo đúng tác nhân, kiến trúc triển khai, ERD và một số sequence/activity cho luồng cốt lõi. Chỉ vẽ khi làm rõ nội dung. Tên tác nhân, hệ thống, bảng, chiều quan hệ và điều kiện chuyển trạng thái phải khớp code/CSDL. Ghi giới hạn của sơ đồ và nguồn dựng. Screenshot dùng giao diện hiện tại, ẩn danh dữ liệu cá nhân.
- Đánh giá dựa trên test thực chạy, các case kiểm thử có đầu vào/kỳ vọng/kết quả, hoặc mô tả kiểm tra thủ công có bằng chứng. Tách rõ hạn chế và hướng phát triển. Không ghi những mục tiêu chưa làm thành “kết quả đã hoàn thành”.

QUY CÁCH BẮT BUỘC TỪ PDF 309
- A4, in một mặt; lề trái 3,5 cm, phải 2 cm, trên/dưới 2,5 cm; header/footer 1 cm. Nội dung Times New Roman 13, giãn dòng 1,2, đầu đoạn thụt 1 cm, paragraph before 6 pt/after 0 pt. Tài liệu tham khảo, bảng, hình, phụ lục và ghi chú dùng giãn dòng 1,0. Không đặt tên đề tài/tác giả/giảng viên hướng dẫn ở header/footer.
- Mỗi chương mở đầu trang mới; số chương Ả Rập; tên chương in hoa, đậm, 14 pt, căn giữa. Đánh số mục tối đa bốn thành phần (ví dụ 1.1.1.1), theo kiểu cấp 1/2/3 của trang 4 PDF; không đặt dấu chấm hay hai chấm sau tiêu đề. Số trang căn giữa, cỡ 13. Bìa chính không đánh số; phần đầu từ Lời cảm tạ đến Danh mục viết tắt dùng số La Mã thường; từ Chương 1 đến Phụ lục dùng số Ả Rập. Mục lục thể hiện tối đa đến mục cấp 2; danh sách bảng/hình phải khớp trang thật.
- Bảng và hình đánh số theo chương (Bảng 1.1, Hình 1.1), đặt ngay sau lần nhắc đầu; tên bảng phía trên căn trái, tên hình phía dưới căn giữa, cỡ 13. Nguồn từ bên ngoài nằm dưới, căn giữa, nghiêng, 11 pt và xuất hiện trong tài liệu tham khảo. Hình cân đối, căn giữa, không có khung, ưu tiên inline with text. Bảng dài qua trang lặp đầu cột. Đơn vị và định dạng số thống nhất theo quy định.
- Tài liệu tham khảo phải khớp trích dẫn hai chiều, tách theo ngôn ngữ, xếp ABC và ghi đủ tác giả/tổ chức, năm, tên, nơi xuất bản/URL, ngày truy cập theo loại nguồn. Phụ lục đặt sau tài liệu tham khảo. Chỉ thêm trang hội đồng sau khi được thông qua nếu thuộc loại báo cáo cần trang đó.
- Bìa chính/phụ bìa dựa trên mẫu trang 8–9 của PDF nhưng không tự áp dụng dòng “KHÓA LUẬN TỐT NGHIỆP ĐẠI HỌC” nếu bài này là báo cáo đồ án/học phần khác; dùng đúng tên loại báo cáo đã được khoa/giảng viên xác nhận.

BÀN GIAO VÀ TỰ KIỂM
- Tạo bản nháp có thể chỉnh sửa (ưu tiên DOCX), xuất thêm PDF, lưu trong thư mục báo cáo mới để không ghi đè project. Trước khi xuất PDF, kiểm tra bố cục thực trên từng trang: bìa, mục lục, các trang đầu, chương mở trang mới, bảng/hình, trang cuối, tài liệu tham khảo và phụ lục. Nếu môi trường không hỗ trợ DOCX/PDF, giao nội dung và bảng hướng dẫn dàn trang, ghi rõ chưa kiểm tra bản in.
- Giao thêm một bảng kiểm cuối: từng yêu cầu PDF → trang PDF quy định → trang báo cáo áp dụng → đạt/chưa đạt; và một bảng đối chiếu từng chức năng/sơ đồ → file code/API/bảng CSDL. Liệt kê các giả định và chỗ cần tôi xác nhận. Không tự tuyên bố hoàn chỉnh khi còn placeholder hoặc nguồn chưa kiểm chứng.
- Dừng ở bản nháp để tôi duyệt nội dung trước khi chốt bìa, cam kết, chữ ký và nộp.
```

## Cần người làm đồ án cung cấp trước khi chốt bản báo cáo

Tên đề tài chính thức; loại báo cáo/học phần; khoa, ngành, mã ngành; họ tên và MSSV; giảng viên hướng dẫn; tháng-năm nộp; có/không có đơn vị thực tập; và mẫu riêng của khoa/giảng viên (nếu có). Đặc biệt cần xác nhận mẫu Quyết định 309 có được áp dụng nguyên vẹn cho đồ án phần mềm này không, vì câu giải thích ở trang 2 nhắc riêng ngành xây dựng và kiến trúc.
