# Các quyết định và bối cảnh đã thảo luận

Tóm tắt các cuộc trao đổi với Claude trên claude.ai (07/10 – 11/12/2026), để Claude Code nắm được vì sao phạm vi và kế hoạch như hiện nay. Mục nào là **quyết định của sinh viên** thì ghi rõ; mục nào chỉ là đề xuất thì ghi là đề xuất.

## Thông tin chung

- Sinh viên, giảng viên hướng dẫn, email: xem `CLAUDE.local.md` (chỉ có trên máy sinh viên). Hệ Cử nhân, kỳ 2026.1.
- Repo hiện tại ở https://github.com/cvkhang/housef (tên trước đây là `housef-gr2`).
- Thầy dặn trong mail nhóm: tên đề tài phải cụ thể (ví dụ của thầy: "Xây dựng CSDL quản lý hồ sơ Đảng viên xã ABC tỉnh Hà Nam"); khi trả lời thầy thì Reply đúng mail đó, không gửi thư mới.

## Phạm vi đề tài đã thay đổi thế nào

1. Bản đầu tiên (đầu tháng 10): mở rộng GR2 bằng app di động cho nhân viên công trường. **Sinh viên quyết định bỏ app di động** vì quá phức tạp và không cần thiết; giao diện web dùng trên điện thoại là đủ.
2. Bản thứ hai: dashboard, cảnh báo trễ hạn, rồi đường găng (CPM) và dự báo trễ hạn bằng học máy. **Sinh viên phản đối**: muốn cải tiến thiết thực, sát nghiệp vụ, không nhét tính năng "bánh vẽ". Học máy cũng không có dữ liệu thật để huấn luyện.
3. Bản cuối (đã nộp): mở rộng HouseF từ quản lý công việc nội bộ thành quản lý trọn vòng đời dự án, có khách hàng tham gia, gồm 5 phân hệ. Claude đề xuất làm 3 phân hệ đầu; **sinh viên quyết định ghi cả 5**, "nặng quá thì bỏ sau". Hạn sửa phiếu (01/11) đã qua nên giờ không bỏ được nữa: vật tư và bảo hành sẽ làm bản tối giản.

## Các quyết định khác

- **Lĩnh vực:** chỉ chọn "Phần mềm doanh nghiệp", không chọn thêm "Trí tuệ nhân tạo ứng dụng" (để không bị xếp vào hội đồng AI và bị hỏi kỹ phần AI).
- **Tên đề tài:** phiếu đang ghi "Xây dựng hệ thống quản lý dự án thiết kế - thi công nội thất". Claude đã đề xuất làm cụ thể hơn, ví dụ "...có sự tham gia của khách hàng" hoặc "...cho Công ty X" nếu có công ty thật. **Chưa thấy sinh viên chốt.** Nếu đổi thì phải hỏi thầy.
- **AI:** ngày 01/12 Claude gợi ý vài tính năng AI thực tế (nhập dự toán từ file Excel/PDF/ảnh, báo cáo tiến độ tuần cho khách, soạn nháp phiếu phát sinh, phân loại yêu cầu bảo hành). Sau khi thấy tiến độ, **kế hoạch hoãn toàn bộ phần AI**: chỉ làm nếu xong 5 phân hệ trước 27/12, nếu không thì ghi vào "Hướng phát triển" của quyển.
- **Giao diện:** **sinh viên sẽ tự thiết kế lại UI, không dùng Claude để thiết kế.** Claude Code chỉ code theo `DESIGN.md` do sinh viên viết, không tự chọn màu, font, layout. Hướng dẫn chung nằm ở `ui-guidelines.md`.
- **Commit:** **sinh viên yêu cầu commit không có bất kỳ dòng ghi công nào cho Claude** (không `Co-Authored-By`, không "Generated with Claude Code", không link session). Đã tắt trong `.claude/settings.json` và ghi trong `CLAUDE.md`.
- **Repo:** **sinh viên chọn dùng tiếp repo `housef-gr2`** thay vì tạo repo mới. Tag `gr2-final` đánh dấu bản đã nộp GR2, dùng để so sánh phần mới trong quyển.

## Những điểm cần biết

- **Dữ liệu và khảo sát:** chưa có công ty nội thất thật để khảo sát hay chạy thử. Kế hoạch: hỏi người quen; nếu không có thì dùng biểu mẫu công khai, cho 3–5 người đóng vai dùng thử, và ghi rõ hạn chế trong quyển. Hội đồng có thể hỏi điểm này.
- **Triển khai cũ:** ngày 01/12, https://housef.vercel.app treo ở màn hình chờ server (backend https://housef.onrender.com không phản hồi). Có thể Render hoặc Supabase gói miễn phí đã bị tạm dừng.
- **Báo cáo GR2 ghi sai link repo**. Quyển ĐATN phải dùng link đúng.
- **Tài liệu trong `docs/` của repo** (`system_docs.md`, `database_design.md`, `ui_style_guide.md`, ...) là đặc tả của GR2, một phần đã cũ (ví dụ `ui_style_guide.md` ghi màu chính `#e1c299` nhưng code dùng `#c89f59`). Tài liệu ĐATN nằm trong `docs/datn/`.
- Các file quy trình, mẫu quyển, phiếu đánh giá của trường nằm ở folder cha `D:\STUDY\HUST\Subject\DATN` (ngoài repo).

## Quyết định ngày 11/12/2026 (thiết kế nghiệp vụ)

- **Tài liệu Claude không lên GitHub:** `CLAUDE.md`, `docs/datn/`, `.claude/` giữ trong `.git/info/exclude`. **Quyết định của sinh viên.** *(Đã thay đổi ngày 15/12: `docs/datn/` lên GitHub sau khi bỏ thông tin cá nhân, để agent trên cloud đọc được.)*
- **Mô hình khách hàng (phương án C), quyết định của sinh viên:**
  - Bảng `customers` lưu bên ký hợp đồng (tên, SĐT, email, địa chỉ, CCCD/MST); một khách có thể có nhiều dự án.
  - `projects.customer_id` thay cho `client_name/phone/email` (migration chuyển dữ liệu cũ sang).
  - Tài khoản đăng nhập là dòng trong `users` với role `CUSTOMER`, liên kết tới `customers`. Khách **không** nằm trong `project_members`, nên API nội bộ mặc định chặn khách.
  - Cổng khách hàng dùng route riêng `/portal/*` (server và client), quyền kiểm tra theo `project.customer_id` trong `utils/project-auth.js`.
  - Quản lý tạo tài khoản khách khi ký hợp đồng, hệ thống sinh mật khẩu tạm, bắt đổi mật khẩu lần đầu. Đăng nhập chung trang, chuyển hướng sang `/portal` theo role. Không cần dịch vụ email.
- **Thanh toán và công nợ (theo thực tế), quyết định của sinh viên:**
  - Đợt thanh toán không gắn với nghiệm thu (đổi 30/12/2026). Mọi đợt đến hạn theo ngày ghi trong lịch; khoản giữ lại (~5%) đến hạn theo ngày hết bảo hành.
  - Bảng `payments` ghi từng lần thu; một đợt thu được nhiều lần. Trạng thái đợt: chưa đến hạn → đến hạn → thu một phần → đã thu.
  - Công nợ hiển thị 2 số: còn phải thu theo hợp đồng (giá trị hiện tại − đã thu) và đã đến hạn chưa thu.
  - Phát sinh được duyệt cộng vào đợt quyết toán; các đợt trước theo % giá trị lúc ký, giữ nguyên.
  - Giá trị hợp đồng (giá bán) tính từ hợp đồng; `projects.actual_cost` không nhập tay nữa mà cộng từ vật tư đã duyệt; `projects.budget` đổi nghĩa thành ngân sách chi phí nội bộ.
- **PDF:** dùng `pdfmake` (JS thuần, nhúng font tiếng Việt; Puppeteer quá nặng cho Render miễn phí). Xuất cả biên bản nghiệm thu và phiếu phát sinh như phiếu ghi.
- **Thiết kế theo phiên bản:** DESIGNER tải bản thiết kế lên theo phiên bản, khách duyệt hoặc yêu cầu sửa (kèm ý kiến). Thuộc phân hệ cổng khách hàng.
- **CSDL:** đã có project Supabase riêng để phát triển. Test chạy trên Postgres riêng (CI dùng service Postgres của GitHub Actions).
- **Seed:** xóa script tạm (`fix_*`, `query_*`, `seed_techcorp`, `sync`); SQL gom vào `database/migrations/` và `database/seeds/`; một script chạy qua `npm run db:migrate`, `npm run db:seed`, từ chối chạy khi trỏ vào CSDL demo.
- **Trạng thái:** Supabase đã khôi phục (11/12). Sinh viên sẽ bổ sung `DESIGN.md` và cài skill UI.

## Quyết định ngày 14/12/2026 (quy tắc nghiệp vụ)

Mọi quy tắc dưới đây là **quyết định của sinh viên**. Quyền và giới hạn phải kiểm tra ở server (service, `utils/project-auth.js`), không chỉ ẩn trên giao diện, và mỗi quy tắc cần có test API.

- **Một hợp đồng cho mỗi dự án:** quan hệ dự án – hợp đồng là 1–1 (`contracts.project_id` là duy nhất). Mọi thay đổi sau khi ký đi qua phiếu phát sinh, không tạo hợp đồng thứ hai.
- **Khóa dự toán sau khi ký:** trước khi ký hợp đồng thì hạng mục dự toán sửa tự do. Khi hợp đồng đã ký thì không được thêm, sửa, xóa hạng mục gốc nữa; mọi thay đổi về khối lượng hay đơn giá phải qua phiếu phát sinh được khách duyệt. Server từ chối các thao tác này kể cả khi gọi thẳng API.
- **Thợ không thấy giá:** người có vai trò `WORKER` trong dự án không nhận được bất kỳ số tiền nào: đơn giá, thành tiền, giá trị hợp đồng, phát sinh, đợt thanh toán, công nợ. Các trường này phải bị loại khỏi response của API, không chỉ ẩn trên giao diện. Thợ vẫn thấy tên hạng mục, khối lượng, đơn vị để làm việc.
  - **Quyền xem tài chính** gom vào một helper duy nhất `canViewFinance` (trong `utils/project-auth.js`), dùng chung cho mọi API có số tiền. Nguyên tắc: chỉ người chịu trách nhiệm về tiền mới thấy tiền (quyền tối thiểu).
    - Thấy giá: `ADMIN`, `BOD`, và `LEAD`, `DEPUTY` của dự án.
    - Không thấy giá: `SUPERVISOR`, `DESIGNER`, `WORKER`.
    - `CUSTOMER` chỉ thấy giá bán của hợp đồng mình (đơn giá, phát sinh, đợt thanh toán, công nợ), không thấy chi phí nội bộ (vật tư, ngân sách, `actual_cost`).
  - **Giá vật tư:** thợ hoặc giám sát đề xuất vật tư gồm tên, quy cách, số lượng, đơn vị, hạng mục, ngày cần, ảnh/ghi chú, **không có ô giá**. `LEAD`/`DEPUTY` nhập số tiền khi duyệt; số tiền đó cộng ngay vào chi phí thực tế của hạng mục. Sau khi mua, nếu giá thực tế khác thì quản lý sửa lại số tiền, mỗi lần sửa ghi vào lịch sử. Trạng thái chỉ gồm: đề xuất → duyệt / từ chối. Không làm báo giá nhà cung cấp hay phiếu nhập kho (đưa vào hướng phát triển).
- **Không tách VAT:** mọi số tiền trong hệ thống (đơn giá, hợp đồng, phát sinh, thanh toán) là một con số duy nhất, không có dòng thuế VAT riêng hay cột "trước thuế / sau thuế". Biên bản và phiếu PDF cũng không có dòng VAT. Ghi điểm này vào phần phạm vi/hạn chế của quyển.
- **Duyệt phát sinh khi khách chưa có tài khoản (phân hệ 1):** `LEAD` hoặc `DEPUTY` được **ghi nhận thay khách** (duyệt hoặc từ chối).
  - Bắt buộc ghi chú khách đồng ý bằng cách nào (Zalo, ký giấy, gọi điện...).
  - Nên đính kèm bằng chứng (ảnh chụp tin nhắn, bản scan), nhưng không bắt buộc.
  - Lịch sử duyệt ghi rõ "ghi nhận thay khách" kèm tên người ghi nhận, phân biệt với lần khách tự bấm.
  - Từ phân hệ 2, khách tự bấm duyệt trên cổng khách hàng là cách chính. **Vẫn giữ nút ghi nhận thay** làm phương án dự phòng cho khách không dùng cổng (ví dụ người lớn tuổi).
- **Bảng `customers` làm ngay trong phân hệ 1:** gồm bảng `customers` và migration chuyển `projects.client_*` sang `projects.customer_id`, vì hợp đồng và phiếu phát sinh PDF cần thông tin bên ký ngay từ đầu, và để dữ liệu chỉ phải chuyển một lần. Tài khoản đăng nhập của khách (`users` role `CUSTOMER` liên kết tới `customers`) để sang phân hệ 2 cùng cổng khách hàng.

## Quyết định ngày 15/12/2026 (cổng khách hàng, phân hệ 2)

Tất cả là **quyết định của sinh viên**, chi tiết kỹ thuật ở `docs/viec-cho-quyet-dinh.md` (QĐ-06, QĐ-07, QĐ-15, QĐ-18 đến QĐ-23).

- **Tệp tải lên là riêng tư (QĐ-06):** mọi tệp (minh chứng, đính kèm, bằng chứng phát sinh, bản thiết kế) để trong bucket riêng, chỉ trả URL ký có hạn khoảng 1 giờ. Lý do: ảnh nhà khách và ảnh tin nhắn Zalo (có tên, số điện thoại) là dữ liệu cá nhân, URL công khai không thu hồi được. Làm trước khi dựng cổng; chậm nhất trước khi nộp quyển.
- **Ảnh khách được xem (QĐ-18):** tự động, chỉ ảnh jpg/png (không PDF) của minh chứng thuộc công việc đã duyệt, chỉ vòng nộp được duyệt. Quản lý có nút "Ẩn khỏi khách" cho từng ảnh, mặc định hiện.
- **Tệp đính kèm công việc tách khỏi minh chứng (QĐ-15, QĐ-19):** để bản vẽ, báo giá nội bộ không lọt lên cổng (và không phá quy tắc thợ không thấy giá).
- **Bản thiết kế (QĐ-20):** `designs` (một bản vẽ theo khu vực) và `design_versions` (v1, v2…). Phiên bản có trạng thái chờ duyệt / đã duyệt / yêu cầu sửa (bắt buộc ý kiến); chỉ phiên bản mới nhất được duyệt; đã duyệt thì khóa.
- **Ghi nhận thay khách khi duyệt thiết kế (QĐ-21):** như phiếu phát sinh (LEAD/DEPUTY, bắt buộc ghi cách khách đồng ý, lịch sử ghi rõ).
- **Tài khoản khách (QĐ-22):** một tài khoản cho mỗi khách hàng; nhiều dự án thì chọn dự án trong cổng.
- **Thông báo (QĐ-07, QĐ-23):** bỏ Socket.IO; số thông báo chưa đọc tự cập nhật mỗi 60 giây. Nút "Sao chép link" trên phiếu phát sinh và bản thiết kế để quản lý gửi khách qua Zalo, vì khách ít khi tự mở cổng và hệ thống không gửi email.

## Quyết định ngày 15/12/2026 (nghiệm thu và thanh toán, phân hệ 3)

- **Gửi lại phiếu nghiệm thu:** khi khách yêu cầu xử lý lại, quản lý có thể sửa và gửi lại cùng phiếu. Hệ thống lưu phạm vi và phản hồi theo từng lần gửi. Khách xác nhận phiên bản hiện đang chờ.
- **Khoản giữ lại bảo hành:** quản lý nhập ngày hết hạn bảo hành trong lịch thanh toán để hệ thống xác định ngày đến hạn của khoản giữ lại.
- **Hai loại phiếu nghiệm thu (28/12/2026, sinh viên yêu cầu làm theo nghiệp vụ thực tế):**
  - Ba mức ngoài đời và chỗ tương ứng: nghiệm thu từng công việc = quản lý duyệt công việc; nghiệm thu giai đoạn = phiếu giai đoạn; nghiệm thu hoàn thành để bàn giao = phiếu bàn giao.
  - Mỗi công việc chỉ ở một phiếu giai đoạn. Phiếu bàn giao gồm mọi công việc (trừ việc đã hủy và việc bảo hành), mỗi hợp đồng một phiếu, chỉ lập và gửi được khi mọi công việc đã xong và mọi phiếu giai đoạn đã được xác nhận.
  - Khách xác nhận được kèm lỗi nhỏ cần khắc phục, nội dung này in trong biên bản. Lỗi lớn thì yêu cầu xử lý lại: mở lại chính công việc đó, sửa rồi gửi lại cùng phiếu.
  - Công việc trong phiếu đang chờ khách hoặc đã xác nhận không đổi trạng thái, không xóa được (QĐ-26).
  - Nguồn: [các mức nghiệm thu theo Nghị định 207/2026](https://viendaotaocanbo.edu.vn/nghiem-thu-cong-trinh-xay-dung/), [thegioimoc.vn](https://thegioimoc.vn/nghiem-thu-noi-that/), [uphome.com.vn](https://uphome.com.vn/nghiem-thu-thi-cong-noi-that). Chưa xác minh nghị định có bắt buộc với nội thất nhà riêng hay không, chỉ dùng để tham khảo cách chia mức.
- **Thanh toán chỉ theo ngày (chốt 30/12/2026, thay quyết định gắn phiếu vào đợt ngày 28/12):** lịch phải lên từ trước, còn phiếu nghiệm thu chỉ có khi đã làm xong, nên đợt để trống phiếu rồi gắn sau không phải là cam kết. Bỏ hẳn đến hạn theo nghiệm thu, kể cả đợt quyết toán. Công trình chậm thì quản lý gửi đề nghị dời ngày kèm lý do để khách duyệt. Phiếu nghiệm thu vẫn dùng để khách xác nhận công việc, xuất biên bản và mở bảo hành.
- **Điều chỉnh lịch thanh toán (chốt 28/12/2026):** tương ứng phụ lục hợp đồng ngoài đời. Đợt đã có khoản thu giữ nguyên, các đợt chưa thu được dời ngày, chèn, bỏ, chia lại tỷ lệ; đợt mới chỉ thêm sau đợt đã thu cuối cùng. Tổng vẫn 100% và đúng một đợt quyết toán, sửa lịch thì bắt buộc ghi lý do. Từ 30/12/2026, lịch đầu tiên và mọi lần sửa đều chỉ áp dụng khi khách duyệt trên cổng, hoặc quản lý ghi nhận khách đồng ý kèm cách đồng ý. Mỗi lúc chỉ một đề nghị chờ duyệt.
- **Quy tắc lịch thanh toán (28/12/2026, sinh viên yêu cầu làm theo nghiệp vụ phổ biến):**
  - Thứ tự: các đợt theo tiến độ → quyết toán → tối đa một khoản giữ lại đến hết bảo hành. Phát sinh cộng hoặc trừ vào đợt quyết toán.
  - Ngày đến hạn từ ngày ký trở đi và theo thứ tự; thu đủ đợt trước mới thu đợt sau; khoản thu ghi nhầm được hủy kèm lý do.
  - Phát sinh giảm không vượt số còn lại của đợt quyết toán; muốn giảm nhiều hơn thì tăng tỷ lệ đợt quyết toán trước.
  - Hệ thống không giới hạn tỷ lệ tạm ứng và tỷ lệ giữ lại, vì các nguồn cho mức khác nhau và hai bên tự thỏa thuận.
  - Nguồn: [mẫu hợp đồng 40/40/20 và 50/40/10](https://luatduonggia.vn/phap-luat/mau-hop-dong-thiet-ke-thi-cong-va-lap-dat-do-noi-that/), [mẫu tạm ứng 30%, thanh toán 97% khi quyết toán, giữ 3% bảo hành](https://mocongty.net/hop-dong-thi-cong-noi-that/), [chia đợt và giữ lại 1–3%](https://www.daibau.vn/bai-viet/323/nhung_djieu_gia_chu_can_biet_khi_lam_hop_djong_thi_cong_noi_that). Quy tắc thứ tự ngày, thu lần lượt và chặn phần giảm là suy ra từ các nguyên tắc trên, không trích từ nguồn.

## Quyết định ngày 15/12/2026 (vật tư, phân hệ 4)

- **Phạm vi đề xuất:** dùng hạng mục thi công có khối lượng dương của hợp đồng đã ký, gồm dòng phát sinh tăng đã duyệt. Thợ và giám sát theo dõi phiếu mình gửi. Trưởng hoặc Phó dự án xử lý phiếu của dự án.
- **Nguồn chi phí:** chi phí vật tư thực tế lấy từ tổng các phiếu đã duyệt. Số đã nhập tay từ GR2 không đưa vào tổng mới. Báo cáo dự án đối chiếu phần chi phí này với ngân sách nội bộ.
- **Bổ sung 28/12/2026 (sinh viên yêu cầu hoàn thiện theo nghiệp vụ thực tế), thay cho phần "trạng thái chỉ gồm đề xuất → duyệt / từ chối" ngày 14/12:**
  - Luồng: đề xuất → duyệt → nhận hàng tại công trình → đã nhận hàng. Kết thúc khác: từ chối, hủy.
  - Trưởng, Phó dự án và Admin cũng gửi được đề xuất. Người duyệt được đổi số lượng, vì công trường có thể còn sẵn một phần.
  - Người đề xuất hoặc quản lý ghi nhận hàng về, nhiều lần cho tới khi đủ. Không nhận vượt số đã duyệt, cần thêm thì gửi đề xuất mới. Nhà cung cấp giao thiếu thì quản lý chốt phiếu kèm lý do. Đếm nhầm thì quản lý sửa số đã nhận kèm lý do.
  - Người đề xuất hủy được phiếu chờ duyệt; phiếu đã duyệt chỉ quản lý hủy, khi chưa nhận hàng. Phiếu hủy không tính vào chi phí.
  - Chi phí vẫn tính từ lúc duyệt và quản lý sửa theo hóa đơn, như quyết định 14/12. Vượt dự toán hạng mục thì cảnh báo khi duyệt, không chặn, vì dự toán là giá bán gồm cả nhân công.
  - Vẫn không làm báo giá nhà cung cấp, kho tổng, xuất kho và công nợ nhà cung cấp (hướng phát triển).
  - Nguồn: [quy trình đặt vật tư ngành xây dựng, nhận hàng nhiều đợt](https://resources.base.vn/productivity/case-study-quy-trinh-dat-vat-tu-va-thanh-toan-vat-tu-nganh-xay-dung/), [vật tư thi công nội thất](https://fastcons.fastwork.vn/quan-ly-vat-tu-thi-cong-noi-that/), [phiếu đề nghị cấp vật tư](https://vattuxd.com/phieu-de-nghi-cap-vat-tu-o-cong-ty-xay-dung-tong-thau). Quy tắc hủy, sửa số đã nhận và mức cảnh báo là suy ra, không trích từ nguồn.

## Quyết định ngày 15/12/2026 (bảo hành, phân hệ 5)

- **Mốc bàn giao (đổi 28/12/2026):** bảo hành tự mở khi khách xác nhận phiếu nghiệm thu bàn giao, thay cho bước quản lý chọn phiếu. Khi tiếp nhận, quản lý kiểm tra thời hạn theo hợp đồng và ghi lý do nếu từ chối. Ngày đến hạn giữ lại nằm trong lịch thanh toán.
- **Đóng yêu cầu:** khi quản lý duyệt công việc sửa chữa, khách thấy yêu cầu đã xử lý. Nếu công việc bị hủy, phiếu quay về chờ tiếp nhận để giao lại. Nếu lỗi tái diễn sau khi xử lý xong, khách gửi phiếu mới để giữ lịch sử từng lần.

## Quyết định ngày 16/12/2026 (sau rà soát code)

Tất cả là **quyết định của sinh viên**, chi tiết ở `docs/viec-cho-quyet-dinh.md` và `docs/datn/review-16-12.md`.

- **Nhật ký hoạt động chặn mặc định (QĐ-25):** mỗi loại bản ghi phải khai báo rõ ai được xem; bản ghi có số tiền chỉ người có `canViewFinance` của đúng dự án thấy; người ngoài dự án không thấy bản ghi của dự án đó. Sửa trước demo 24/12.
- **PDF có thông tin bên thi công (QĐ-01):** lấy từ một cấu hình dùng chung, dữ liệu công ty giả định và ghi rõ là giả định.
- **Không đổi môi trường sát demo (QĐ-04):** giữ Node 22 đến sau buổi bảo vệ.
