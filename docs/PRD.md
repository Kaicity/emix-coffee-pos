# E-MIX COFFEE POS - PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Tổng Quan Sản Phẩm (Overview)
* **Tên dự án:** E-Mix Coffee POS (Point of Sale)
* **Mô hình phục vụ:** Order tại quầy & Gọi nhận nước (Counter Order & Pager/Queue Pickup Model).
  * **Quy trình hoạt động thực tế:** Khách gọi món tại quầy POS ➔ Thanh toán ngay ➔ Nhận hóa đơn + Mã số gọi / Thiết bị rung (Pager) ➔ Khách tự do tìm chỗ ngồi ➔ Quầy Bar pha chế ➔ Khi hoàn thành, nhân viên kích hoạt chuông rung / gọi số ➔ Khách tự ra quầy nhận nước.
  * **Lưu ý nghiệp vụ:** Không quản lý sơ đồ bàn. Khách tự do chọn vị trí, đổi chỗ hoặc rời bàn mà hệ thống không cần khai báo hay theo dõi bàn.
* **Đối tượng sử dụng:** Nhân viên thu ngân (Staff), Nhân viên pha chế (Barista) và Quản lý (Admin).
* **Mục tiêu:** Cung cấp giải pháp bán hàng nhanh chóng, chính xác, tối ưu hóa thao tác chạm/click tại quầy trên Desktop và Tablet, đồng thời điều phối pha chế theo hàng đợi realtime và báo cáo doanh thu minh bạch.
* **Ngôn ngữ:** 100% Tiếng Việt.

---

## 2. Phạm Vi & Tính Năng MVP (Key Features)

### 2.1. Đăng Nhập & Phân Quyền (Auth & RBAC)
* **Phân quyền (Roles):**
  * `Admin`: Toàn quyền truy cập Dashboard, Quản lý Menu, Quản lý Nhân viên, Lịch sử Đơn hàng, Màn hình Pha chế và Cấu hình hệ thống.
  * `Staff` (Nhân viên thu ngân / Barista): Truy cập giao diện POS Bán hàng, Màn hình Pha chế (KDS) và xem Lịch sử đơn hàng trong ca làm việc.
* **Xác thực:** Đăng nhập bằng Email/Password hoặc Mã PIN nhân viên qua Supabase Auth.

### 2.2. Giao Diện POS Order Bán Hàng (Counter POS)
* **Bố cục màn hình:**
  * **Bên trái (65% - 70%):** Danh mục sản phẩm (Categories) & Lưới danh sách món (Product Grid).
  * **Bên phải (30% - 35%):** Đơn hàng hiện tại (Current Cart / Order Sheet).
* **Thao tác Order:**
  * Chọn Danh mục: Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh.
  * Click/Tap vào món để thêm vào giỏ hàng.
  * **Modal Tùy Chọn Món (Product Customization Modal):**
    * Chọn Size (Ví dụ: Size S, M, L với giá chênh lệch).
    * Chọn Topping kèm theo (Ví dụ: Trân châu, Thạch, Foam kem,...).
    * Nhập ghi chú món (Ví dụ: "Ít đá", "70% ngọt", "Không lấy ống hút").
  * **Thao tác trên giỏ hàng:**
    * Tăng/Giảm số lượng trực tiếp.
    * Xóa món khỏi đơn hàng.
    * Chọn Loại đơn: `☕ Uống tại quán (Dine-in)` hoặc `🛍️ Mang đi (Takeaway)`.
    * Gán **Mã Thẻ Rung / Thiết bị gọi nước** (Pager #, ví dụ: Thẻ #05) hoặc tự động sinh **Số thứ tự gọi món** (Queue #).
    * Hiển thị realtime: Tiền hàng, Giảm giá (nếu có), Tổng thanh toán.

### 2.3. Màn Hình Pha Chế & Điều Phối Nhận Nước (Barista KDS & Order Pickup Queue)
* **Bố cục màn hình Barista / KDS:**
  * Hiển thị danh sách các đơn hàng cần pha chế theo thời gian thực (Supabase Realtime).
  * Phân chia thành các cột/trạng thái trực quan:
    * `Chờ pha chế` (Pending / Queue - Màu vàng cam): Đơn hàng mới thanh toán tại quầy đang chờ Barista tiếp nhận.
    * `Đang pha chế` (In Progress / Preparing - Màu xanh dương): Barista đang làm món.
    * `Sẵn sàng nhận nước` (Ready for Pickup - Màu xanh lá): Món đã xong, kích hoạt chuông rung / gọi số thứ tự mời khách ra lấy nước.
    * `Đã nhận / Hoàn tất` (Completed): Khách đã trả lại thẻ rung và lấy nước.
* **Chi tiết hiển thị trên từng thẻ đơn:**
  * Số thứ tự đơn / Mã thẻ rung (nổi bật font lớn).
  * Loại đơn: `[Tại quán]` hay `[Mang đi]`.
  * Thời gian chờ từ lúc thanh toán (đổi màu cảnh báo nếu quá 10 phút).
  * Danh sách từng món kèm Size, Topping và Ghi chú pha chế riêng.
* **Thao tác nhanh 1 chạm:**
  * Nút "Bắt đầu pha chế" ➔ Nút "Xong & Bấm chuông gọi" ➔ Nút "Đã giao nước".

### 2.4. Thanh Toán (Checkout & Payment)
* **Phương thức thanh toán:**
  * Tiền mặt (Cash).
  * Chuyển khoản ngân hàng / Mã QR (Bank Transfer / QR Code).
* **Tính toán tiền:**
  * Gợi ý số tiền khách đưa (ví dụ: 50k, 100k, 200k, 500k hoặc đúng số tiền).
  * Tự động tính tiền thừa trả lại khách.
* **Xác nhận thanh toán & In phiếu:**
  * Lưu giao dịch thanh toán thành công, chuyển đơn sang hàng đợi pha chế.
  * In hóa đơn bán hàng K80 hiển thị nổi bật **SỐ GỌI / MÃ THẺ RUNG** để khách và quầy Bar dễ đối chiếu.

### 2.5. Dashboard & Báo Cáo (Real-time Analytics)
* **Chỉ số kinh doanh trong ngày:**
  * Tổng doanh thu hôm nay.
  * Tổng số đơn hàng hôm nay.
  * Giá trị trung bình/đơn hàng (Doanh thu / Số đơn).
  * Số lượng đơn đang chờ pha chế (In-Queue).
* **Món bán chạy (Top Selling Products):**
  * Biểu đồ/Danh sách các món được gọi nhiều nhất trong ngày/tuần.

### 2.6. Lịch Sử Đơn Hàng (Order History)
* **Danh sách đơn hàng:**
  * Mã đơn (Order Code), Số gọi / Thẻ rung (Pager #), Thời gian tạo, Nhân viên thực hiện, Loại đơn (Tại quán / Mang đi), Tổng tiền, Phương thức thanh toán, Trạng thái phục vụ (`pending`, `preparing`, `ready`, `completed`, `cancelled`).
* **Chi tiết đơn hàng:**
  * Xem danh sách món, size, topping, ghi chú, thông tin thanh toán và lịch sử thao tác.

### 2.7. Quản Lý Menu & Danh Mục (Menu Management)
* **Quản lý danh mục (Category CRUD):** Thêm, sửa, xóa, sắp xếp thứ tự hiển thị.
* **Quản lý món (Product CRUD):**
  * Tên món, danh mục, giá gốc, hình ảnh đại diện.
  * Đặt trạng thái: `Đang bán` (Active) / `Ngừng bán` (Out of stock).
* **Quản lý Size & Topping:**
  * Thiết lập bảng size và mức giá chênh lệch.
  * Thiết lập danh sách topping và giá tiền tương ứng.

---

## 3. Yêu Cầu Giao Diện & Trải Nghiệm Người Dùng (UI/UX Requirements)

* **Chuẩn POS chuyên nghiệp:** Nút bấm lớn, khoảng cách chuẩn touch-friendly cho màn hình cảm ứng (Tablet/POS All-in-one).
* **Tốc độ:** Thao tác thêm món vào giỏ hàng và chuyển trạng thái pha chế phải tức thì (< 100ms UI response).
* **Trạng thái ứng dụng (UX Feedback):**
  * Loading skeletons cho danh sách món & đơn hàng.
  * Empty state rõ ràng khi giỏ hàng trống hoặc không có đơn trong hàng đợi Barista.
  * Toast / Audio notification thân thiện khi có đơn mới hoặc khi gọi khách lấy nước.
* **Đa thiết bị:** Responsive chuẩn trên Desktop (1920x1080, 1366x768) và Tablet (iPad 10.2", Android Tablet 10").

---

### 2.8. Quản Lý Nguyên Liệu & Tồn Kho (Inventory & Ingredients)
* **Danh mục Nguyên vật liệu (Raw Ingredients):**
  * Tên nguyên liệu, Mã SKU, Đơn vị tính cơ bản (ml, g, cái, lon, hộp,...).
  * Đơn giá nhập trung bình (Cost Price), Tồn kho tối thiểu cảnh báo (Min Stock Alert).
  * Số lượng tồn kho hiện tại (Current Stock).
* **Nghiệp vụ Nhập kho & Điều chỉnh kho (Stock Transactions):**
  * Nhập hàng từ nhà cung cấp (Import Stock): ghi nhận số lượng, đơn giá, nhà cung cấp, tổng tiền.
  * Kiểm kê & Điều chỉnh kho (Stock Audit / Adjustment): ghi nhận hao hụt, hư hỏng, cân chỉnh số liệu thực tế kèm lý do.
  * Lịch sử biến động kho (Audit Log): Theo dõi chi tiết mọi thao tác nhập/xuất/bán hàng/hủy đơn.
* **Cảnh báo tồn kho:**
  * Thông báo visual khi nguyên liệu chạm ngưỡng tối thiểu hoặc sắp hết hàng.
  * Tự động cảnh báo trên POS nếu món chứa nguyên liệu đã hết.

### 2.9. Công Thức Món & Định Lượng (BOM / Recipe Management)
* **Thiết lập Công thức (Bill of Materials - BOM):**
  * Định lượng nguyên liệu chi tiết cho từng Món ăn theo từng Size cụ thể (Ví dụ: Trà Sữa Oolong Size M gồm 150ml nước cốt trà, 30g bột sữa, 20ml đường, 1 ly nhựa, 1 nắp, 1 ống hút).
  * Định lượng nguyên liệu cho từng Topping (Ví dụ: 1 phần Topping Trân châu = 35g trân châu nấu chín).
* **Tự động tính Giá vốn tiêu chuẩn (Standard Food Cost):**
  * Tự động tổng hợp chi phí nguyên liệu theo công thức và giá vốn nguyên liệu hiện tại để đưa ra giá vốn tiêu chuẩn cho từng món/size.
  * Hỗ trợ cập nhật nhanh tỷ lệ nguyên liệu khi thay đổi công thức pha chế.

### 2.10. Quản Lý Giá Vốn & Lợi Nhuận (COGS & Profit Margin)
* **Tính toán Giá vốn hàng bán (Cost of Goods Sold - COGS):**
  * Tự động tính COGS thực tế cho từng đơn hàng ngay khi thanh toán dựa trên công thức món và giá vốn nguyên vật liệu.
* **Báo cáo Lợi nhuận & Biên lợi nhuận:**
  * Báo cáo Lợi nhuận gộp (Gross Profit = Doanh thu - COGS).
  * Phân tích Tỷ suất lợi nhuận (Profit Margin % = Lợi nhuận gộp / Doanh thu) theo từng Món ăn, Danh mục và theo Khoảng thời gian (Ngày/Tuần/Tháng).
  * Biểu đồ so sánh trực quan giữa Doanh thu - Giá vốn - Lợi nhuận.

### 2.11. Quản Lý Nhân Viên, Phân Quyền, Ca Làm Việc & Chấm Công (Staff & Shift Management)
* **Quản lý Hồ sơ & Phân quyền Tài khoản (Admin Staff Management):**
  * Admin tạo mới tài khoản nhân viên (Email, Tên, Số điện thoại, Mã PIN, Ảnh đại diện, Vai trò: Admin, Staff - đảm nhiệm linh hoạt thu ngân, pha chế và phục vụ).
  * Chỉnh sửa thông tin, đổi mật khẩu/PIN, tạm khóa hoặc xóa quyền truy cập của nhân viên.
* **Quản lý Ca làm việc (Shifts & Scheduling):**
  * Thiết lập danh mục ca làm việc (Ca sáng: 06:30 - 12:00, Ca chiều: 12:00 - 17:30, Ca tối: 17:30 - 22:30).
  * Lập lịch phân ca làm việc cho nhân viên theo tuần/tháng.
* **Chấm công & Điểm danh (Timekeeping & Attendance):**
  * Nhân viên Check-in / Check-out vào ca trực tiếp trên hệ thống POS bằng Mã PIN.
  * Tự động tính toán tổng số giờ làm việc thực tế, cảnh báo đi trễ / về sớm.
  * Báo cáo bảng công tổng hợp hàng tháng của nhân viên.
* **Mở/Đóng ca & Bàn giao tiền mặt (Cash Drawer Shift Handover):**
  * Nhân viên khai báo Tiền đầu ca (Opening Cash Float) khi bắt đầu mở ca bán hàng.
  * Cuối ca: Khai báo Tiền mặt thực tế kiểm đếm (Actual Cash Counted).
  * Hệ thống tự động đối soát: Doanh thu tiền mặt hệ thống ghi nhận vs Tiền mặt thực tế -> Tính số tiền thừa/thiếu (Cash Difference) và in Phiếu kết ca bàn giao.

---

## 3. Yêu Cầu Giao Diện & Trải Nghiệm Người Dùng (UI/UX Requirements)

* **Chuẩn POS chuyên nghiệp:** Nút bấm lớn, khoảng cách chuẩn touch-friendly cho màn hình cảm ứng (Tablet/POS All-in-one).
* **Tốc độ:** Thao tác thêm món vào giỏ hàng và chuyển trạng thái pha chế phải tức thì (< 100ms UI response).
* **Trạng thái ứng dụng (UX Feedback):**
  * Loading skeletons cho danh sách món & đơn hàng.
  * Empty state rõ ràng khi giỏ hàng trống hoặc không có đơn trong hàng đợi Barista.
  * Toast / Audio notification thân thiện khi có đơn mới hoặc khi gọi khách lấy nước.
* **Đa thiết bị:** Responsive chuẩn trên Desktop (1920x1080, 1366x768) và Tablet (iPad 10.2", Android Tablet 10").

---

## 4. Khả Năng Mở Rộng Trong Tương Lai (Future Scalability)
1. **Hệ thống Khách hàng thân thiết (Loyalty & Membership):** Tích điểm qua số điện thoại, hạng thành viên, voucher & khuyến mãi.
2. **Màn hình phụ hiển thị gọi số (Customer Display Screen / TV Pickup Board):** Màn hình treo tường hiển thị danh sách số thứ tự đang chuẩn bị & số thứ tự đã sẵn sàng nhận.
3. **Đặt hàng Online qua mã QR tại bàn (QR Table Ordering) hoặc Web App đặt trước (Pre-order).**

