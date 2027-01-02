# Kịch bản demo theo user story

Dùng cho buổi phản biện: demo khoảng 20 phút, phần còn lại của buổi dành cho hỏi đáp. Người và công trình trong kịch bản là hư cấu, ảnh công trình chỉ để minh họa (nguồn ở `database/demo/NGUON-ANH.md`).

Câu chuyện đi theo ba căn nhà ở ba thời điểm: căn 2104 vừa chốt báo giá, căn 1508 đang lắp đồ gỗ, căn 0906 đã bàn giao và đang bảo hành. Người nghe thấy trọn vòng đời mà không phải chờ tạo dữ liệu.

## Nhân vật

| Người | Vai trò | Điều họ cần |
|---|---|---|
| Phạm Đức Long | Trưởng dự án | Không thất thoát tiền, không cãi nhau với khách vì "em có nói miệng rồi" |
| Nguyễn Thị Mai Anh | Chủ căn 1508 | Biết nhà làm tới đâu, tiền tăng thêm vì cái gì |
| Nguyễn Văn Bình | Thợ mộc | Mở điện thoại là biết hôm nay làm gì, thiếu vật tư thì báo ngay |
| Trần Hữu Phúc | Chủ căn 0906 | Hỏng thì báo được và biết ai tới sửa |
| Trần Quốc Việt | Giám đốc | Biết dự án nào trễ, khách nào còn nợ |

## Chuẩn bị

1. Dựng lại dữ liệu vào sáng ngày demo hoặc tối hôm trước (mục "Dựng lại dữ liệu"). Các hạn và công nợ tính theo ngày demo.
2. Mở trang trước giờ demo khoảng 5 phút để server Render kịp khởi động.
3. Đăng nhập sẵn ba cửa sổ. Các tab của cùng một trình duyệt dùng chung đăng nhập, nên cần ba trình duyệt hoặc hồ sơ trình duyệt khác nhau:
   - **Cửa sổ A**, toàn màn hình: Trưởng dự án.
   - **Cửa sổ B**, thu nhỏ bằng khổ điện thoại: Khách hàng, nhà đang thi công.
   - **Cửa sổ C**, thu nhỏ bằng khổ điện thoại: Thợ thi công.
4. Chép hai ảnh ra màn hình nền: `1508-canh-tu-bep.jpg` và `0906-canh-tu-xe.jpg` trong `database/demo/anh/`.
5. Server chỉ cho 20 lần đăng nhập mỗi 15 phút từ một địa chỉ mạng. Không tập dượt liên tục ngay trước giờ demo.

## Mở đầu (1 phút)

> "Một căn hộ làm nội thất kéo dài một tới hai tháng và gần như luôn phát sinh. Hiện nay báo giá nằm ở Excel, ảnh nằm trong Zalo, còn phát sinh thì nói miệng. Tới lúc quyết toán hai bên không khớp số. HouseF đưa khách hàng, người quản lý và thợ vào cùng một hệ thống, và mọi thay đổi về tiền đều phải được khách duyệt. Em xin kể qua ba căn nhà."

## Chương 1. Chốt hợp đồng, căn 2104 (3 phút)

**User story:** Là Trưởng dự án, tôi muốn chốt dự toán và lịch thanh toán thành văn bản, để sau này mọi thay đổi đều có mốc so sánh.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| A | Dự án → Căn hộ 2104 → tab **Hợp đồng** | "Khách vừa đồng ý báo giá. Dự toán bảy hạng mục, khối lượng nhân đơn giá, tổng **95.270.000 đ**." |
| A | **Ký hợp đồng** → xác nhận | "Ký xong thì dự toán khóa lại. Từ đây muốn đổi giá chỉ còn một đường là phiếu phát sinh." |
| A | Tab **Nghiệm thu** → **Lập lịch thanh toán** → **Thêm đợt**. Điền: Đặt cọc 40%, Đồ gỗ về tới công trình 40%, Quyết toán 20%, mỗi đợt một ngày → **Gửi khách duyệt** | "Chia 40, 40, 20 là cách nhiều đơn vị nội thất đang dùng. Tổng phải đủ 100% mới gửi được." |
| A | **Ghi nhận khách duyệt**, ghi "Bà Lan ký lịch thanh toán bản giấy tại văn phòng" | "Bà Lan lớn tuổi, không dùng web. Trưởng dự án ghi nhận thay, nhưng bắt buộc nói rõ khách đồng ý bằng cách nào." |

**Kết quả:** đợt đặt cọc hiện **38.108.000 đ**.

## Chương 2. Khách theo dõi và đổi ý giữa chừng, căn 1508 (5 phút)

**User story:** Là chủ nhà, tôi muốn xem tiến độ và tự duyệt từng thay đổi về tiền, để lúc quyết toán không bất ngờ.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| B | Trang **Tiến độ**, kéo xuống ảnh công trình | "Chị Mai Anh đi làm cả ngày. Chị mở điện thoại là thấy 8 trên 14 việc đã xong và ảnh thật. Chỉ ảnh đã được quản lý duyệt mới hiện ở đây." |
| B | **Cần duyệt** → **Vị trí đèn LED tủ bếp** → **Duyệt phiên bản 1** | "Hôm qua chị ra xem tủ, muốn thêm đèn dưới tủ bếp. Thiết kế đã gửi bản vẽ, chị duyệt." |
| B | Mở **Mặt đứng tủ bếp**, chỉ phiên bản 1 và 2 | "Bản đầu bị trả lại vì chị cao 1m55, không với tới tủ trên. Bản sau hạ xuống 10 cm. Lịch sử này giữ nguyên." |
| A | Căn hộ 1508 → tab **Hợp đồng** → **Lập phiếu phát sinh** (nội dung ở dưới) → **Lưu phiếu nháp** → mở PS-02 → **Gửi khách duyệt** | "Có thêm và có bớt: thêm đèn LED, bỏ một tab đầu giường. Khách đang xem giá trị cũ **193.960.000 đ**, chưa đổi đồng nào." |
| B | **Cần duyệt** → PS-02 → **Duyệt phát sinh 1.130.000 đ** | "Hộp xác nhận báo trước giá trị hợp đồng mới. Chị bấm duyệt." |
| B | **Tải phiếu PDF** | "Phiếu có giá trị trước, sau và giờ khách đồng ý." |
| A | Tải lại tab **Hợp đồng** | "Giá trị tự lên **195.090.000 đ**. Không ai sửa tay con số này được." |

Nội dung phiếu PS-02:

- Tiêu đề: Thêm đèn LED tủ bếp, bớt một tab đầu giường. Lý do: Chị Mai Anh chốt sau khi xem thùng tủ tại nhà.
- Dòng 1, hạng mục mới: nhóm Bếp, Đèn LED âm đáy tủ bếp trên, 4,2 md, 650.000 đ.
- Dòng 2, chọn hạng mục có sẵn "Tab đầu giường", khối lượng -1.

## Chương 3. Một ngày của thợ (4 phút)

**User story:** Là thợ mộc, tôi muốn nhận việc, nộp ảnh và báo thiếu vật tư ngay trên điện thoại, để không phải gọi điện hỏi lại.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| C | **Việc của tôi** → **Lắp mặt đá và cánh tủ bếp**, kéo xuống phần thảo luận | "Anh Bình thấy đúng việc của mình, hạn, và lời dặn của chủ nhà: cánh cạnh tủ lạnh mở sang trái." |
| C | **Gửi minh chứng** → **Chọn tệp** `1508-canh-tu-bep.jpg` → **Gửi 1 ảnh để duyệt** | "Muốn báo xong phải có ảnh. Ảnh này khách chưa thấy vì chưa ai duyệt." (Chờ bảng gửi ảnh tự đóng, mất vài giây; rời trang sớm thì việc chưa chuyển sang Chờ duyệt.) |
| C | **Dự án** → Căn hộ 1508 → tab **Vật tư** → **Đề xuất vật tư**: hạng mục Tủ bếp dưới, Bản lề giảm chấn, 24 chiếc, cần ngày mai | "Cả màn hình này không có một con số tiền nào. Thợ không được xem giá, và chặn ở server chứ không chỉ ẩn trên giao diện." |
| A | Căn hộ 1508 → mở việc vừa nộp → **Duyệt hoàn thành**. Làm tương tự với **Lắp tủ áo phòng ngủ chính** | "Quản lý chấm chất lượng. Điểm này đi vào đánh giá nhân viên. Nếu không đạt thì trả lại kèm lý do, như việc sơn tường đã bị trả một lần." |
| A | Tab **Vật tư** → Bản lề giảm chấn → **Duyệt đề xuất**, chi phí 1.152.000 | "24 chiếc, 48.000 đồng một chiếc. Chi phí cộng vào hạng mục tủ bếp dưới, vượt dự toán thì hệ thống cảnh báo." |

## Chương 4. Nghiệm thu rồi thu tiền (3 phút)

**User story:** Là Trưởng dự án, tôi muốn khách xác nhận từng phần đã xong, để đòi tiền có căn cứ.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| A | Tab **Nghiệm thu** → **Lập phiếu nghiệm thu**: "Nghiệm thu tủ bếp và tủ áo", chọn ba việc lắp đặt → **Lưu phiếu** → **Gửi khách nghiệm thu** | "Chỉ việc đã duyệt mới đưa vào phiếu được, và mỗi việc chỉ nằm trong một phiếu." |
| B | **Cần duyệt** → mở phiếu → **Xác nhận nghiệm thu**, ghi "Cánh tủ áo ngoài cùng chỉnh lại cho đều" → **Tải biên bản PDF** | "Chị vẫn ghi được lỗi nhỏ. Biên bản có phần ký hai bên để in ra lưu hồ sơ. Phiếu phần thô trước đó chị đã trả lại một lần vì ổ cắm sai cao độ." |
| A | Kéo xuống **Đợt thanh toán** → **Đợt 2** → **Ghi nhận khoản thu** 65.450.000 | "Khách chuyển khoản, em ghi nhận. Đã thu **140.250.000 đ**, còn phải thu **54.840.000 đ**. Phát sinh được cộng vào đợt quyết toán." |

## Chương 5. Sau bàn giao, căn 0906 (2 phút)

**User story:** Là khách đã nhận nhà, tôi muốn báo hỏng và biết khi nào có người tới, để không bị bỏ rơi sau khi trả tiền.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| B | Đăng xuất, đăng nhập **Khách hàng, nhà đã bàn giao** → **Bảo hành** | "Anh Phúc nhận nhà hơn ba tháng. Một lỗi đã sửa, một lỗi bị từ chối vì làm rơi nồi vào mặt đá, có ghi lý do." |
| B | **Gửi yêu cầu bảo hành**: Cánh tủ áo bị xệ; Phòng ngủ, cánh bên phải; ảnh `0906-canh-tu-xe.jpg` | "Bắt buộc có ảnh để thợ biết mang đồ gì theo." |
| A | Căn hộ 0906 → tab **Bảo hành** → mở yêu cầu → **Giao việc sửa chữa** cho Nguyễn Văn Bình | "Yêu cầu thành công việc của thợ, đi đúng quy trình nộp ảnh và duyệt vừa rồi. Khách thấy trạng thái đổi sang Đang xử lý." |

## Chương 6. Góc nhìn giám đốc và phân quyền (2 phút)

**User story:** Là giám đốc, tôi muốn thấy chỗ đang có vấn đề mà không phải hỏi từng người.

| Cửa sổ | Thao tác | Lời nói |
|---|---|---|
| B | Vẫn là tài khoản anh Phúc, sửa địa chỉ thành `/portal/p/1/payments` | "Anh Phúc thử mở công nợ của chị Mai Anh: không tìm thấy dự án. Hệ thống không lộ cả việc dự án đó có tồn tại." |
| A | Đăng xuất, đăng nhập **Ban giám đốc** → **Tổng quan** | "Hai việc quá hạn, đều ở quán cà phê Góc Phố." |
| A | Quán cà phê Góc Phố → tab **Nghiệm thu** | "Khách còn nợ **68.000.000 đ** đã đến hạn. Giám đốc xem được hết nhưng không duyệt thay Trưởng dự án." |

**Kết:**

> "Từ báo giá tới bảo hành, mỗi thay đổi về tiền đều có người đề nghị, người duyệt và thời điểm. Phần demo của em xin dừng ở đây."

## Bản rút gọn 10 phút

Giữ chương 2, chương 3 (bỏ đề xuất vật tư) và chương 4. Chương 1, 5, 6 kể bằng lời trên màn hình có sẵn.

## Khi có sự cố

- **Server khởi động chậm:** kể phần mở đầu trong lúc chờ.
- **Một bước lỗi:** không thử lại quá một lần. Mở dữ liệu có sẵn cùng loại: PS-01 thay cho PS-02, phiếu phần thô thay cho phiếu tủ bếp, yêu cầu ngăn kéo thay cho cánh tủ.
- **Mất mạng:** chạy bản cục bộ đã dựng sẵn trên máy (mục dưới).
- **Báo đăng nhập quá nhiều lần:** chờ 15 phút hoặc chuyển sang mạng điện thoại.

## Chỗ khác với thực tế, trả lời khi bị hỏi

| Câu hỏi | Trả lời |
|---|---|
| Ngoài đời thu tiền theo mốc công việc, sao hệ thống chỉ theo ngày? | Tên đợt vẫn theo mốc. Ngày đến hạn là ngày hai bên thống nhất, nên công nợ quá hạn tính được rõ ràng. Mốc trễ thì gửi khách duyệt lại lịch. |
| Ký hợp đồng chỉ là bấm nút? | Hợp đồng giấy vẫn ký ngoài đời. Hệ thống ghi nhận ngày ký và khóa dự toán, không thay chữ ký số. |
| Phí thiết kế ở đâu? | Đồ án quản lý từ hợp đồng thi công. Nhiều đơn vị trừ phí thiết kế vào hợp đồng thi công, khi đó đưa vào như một dòng dự toán. |
| Có thuế VAT không? | Đơn giá là giá khách trả. Hóa đơn thuế do phần mềm kế toán xử lý, ngoài phạm vi. |
| Hết 12 tháng hệ thống có tự chặn bảo hành không? | Chưa. Quản lý từ chối và ghi lý do. Đây là hướng phát triển tiếp. |

Nguồn tham khảo về quy trình và cách chia đợt: [quy trình làm việc của Mê Nội Thất](https://menoithat.vn/quy-trinh-lam-viec), [hợp đồng thi công nội thất, Luật Dương Gia](https://luatduonggia.vn/?p=753910), [đơn giá thi công chung cư, Doctor Nội Thất](https://doctornoithat.com/thi-cong-noi-that-chung-cu/).

## Dựng lại dữ liệu

Dự án yêu cầu Node 22. Máy chỉ có bản Node khác thì yarn từ chối; khi đó trong `server/` thay `yarn demo` bằng `node scripts/demo.js`, giữ nguyên các tham số.

Lệnh `yarn demo` trong `server/` xóa toàn bộ dữ liệu ứng dụng rồi dựng lại bốn dự án; chỉ tài khoản quản trị (ADMIN) được giữ. Id luôn bắt đầu từ 1: căn 1508 là `/projects/1`, căn 0906 là `/projects/2`, căn 2104 là `/projects/3`, quán Góc Phố là `/projects/4`. Tài khoản nằm trong ô "Tài khoản dùng thử" ở trang đăng nhập.

- **Bản triển khai:** `yarn demo --yes --allow-protected --backup <thư mục sao lưu>`. Mất khoảng 2 đến 3 phút. Thêm `--ngay YYYY-MM-DD` nếu dựng vào tối hôm trước. Lệnh sao lưu mọi bảng ra JSON trước khi xóa. Tệp ảnh cũ trên Storage không bị xóa.
- **Máy cục bộ:** bật `yarn storage:local` ở một cửa sổ, đặt `SUPABASE_URL` như ghi chú trong `server/scripts/storage-local.js`, rồi `yarn db:migrate` và `yarn demo --yes`. Dùng cách này để chụp ảnh cho quyển và để dự phòng mất mạng. Tệp nằm trong bộ nhớ nên tắt `storage:local` thì phải dựng lại.

## Đã kiểm tra

Ngày 02/01/2027, toàn bộ thao tác ở sáu chương đã chạy bằng trình duyệt trên bản cục bộ, khổ máy tính cho quản lý và giám đốc, khổ iPhone 13 cho khách và thợ. Cùng ngày đã chạy lại trên bản triển khai (Vercel, Render, Supabase) bằng trình duyệt tự động, mọi bước đạt. Lần chạy này làm thay đổi dữ liệu mẫu, nên phải dựng lại trước khi demo.
