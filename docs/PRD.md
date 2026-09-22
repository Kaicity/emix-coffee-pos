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

## 4. Khả Năng Mở Rộng Trong Tương Lai (Future Scalability)
1. **Quản lý Kho & Nguyên liệu (Inventory & Ingredients):** Trừ tồn kho tự động khi bán món.
2. **Công thức món (BOM / Recipe Management):** Định lượng nguyên liệu cho từng món/size.
3. **Quản lý Giá vốn & Lợi nhuận (COGS & Profit Margin).**
4. **Hệ thống Khách hàng thân thiết (Loyalty & Membership):** Tích điểm qua số điện thoại, voucher.
5. **Màn hình phụ hiển thị gọi số (Customer Display Screen / TV Pickup Board):** Màn hình treo tường hiển thị danh sách số thứ tự đang chuẩn bị & số thứ tự đã sẵn sàng nhận.
