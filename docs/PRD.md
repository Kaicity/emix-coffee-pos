# E-MIX COFFEE POS - PRODUCT REQUIREMENTS DOCUMENT (PRD)

## 1. Tổng Quan Sản Phẩm (Overview)
* **Tên dự án:** E-Mix Coffee POS (Point of Sale)
* **Mô hình phục vụ:** Order tại quầy (Counter Order Model) kết hợp quản lý bàn & mang đi.
* **Đối tượng sử dụng:** Nhân viên thu ngân (Staff) và Quản lý (Admin).
* **Mục tiêu:** Cung cấp giải pháp bán hàng nhanh chóng, chính xác, tối ưu hóa thao tác chạm/click tại quầy trên Desktop và Tablet, đồng thời quản lý thực đơn, đơn hàng và báo cáo doanh thu theo thời gian thực.
* **Ngôn ngữ:** 100% Tiếng Việt.

---

## 2. Phạm Vi & Tính Năng MVP (Key Features)

### 2.1. Đăng Nhập & Phân Quyền (Auth & RBAC)
* **Phân quyền (Roles):**
  * `Admin`: Toàn quyền truy cập Dashboard, Quản lý Menu, Quản lý Nhân viên, Lịch sử Đơn hàng và Cấu hình hệ thống.
  * `Staff` (Nhân viên): Chỉ truy cập giao diện POS Bán hàng, xem Sơ đồ Bàn và xem Lịch sử đơn hàng trong ca làm việc.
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
    * Gắn Bàn hoặc chọn "Mang đi".
    * Hiển thị realtime: Tiền hàng, Giảm giá (nếu có), Tổng thanh toán.

### 2.3. Quản Lý Bàn & Mang Đi (Table Management)
* **Danh sách & Sơ đồ bàn:**
  * Trạng thái trực quan:
    * `Trống` (Màu xanh/Xám lá nhẹ - Sẵn sàng nhận khách).
    * `Đang sử dụng` (Màu cam/Vàng - Đang có order chưa thanh toán).
    * `Đã thanh toán` (Màu xanh dương/Lục - Đã xong).
* **Tính năng:**
  * Chọn bàn khi tạo đơn hoặc chọn tùy chọn "Mang đi" (Takeaway).
  * Chuyển bàn (Transfer Table) khi khách đổi chỗ.

### 2.4. Thanh Toán (Checkout & Payment)
* **Phương thức thanh toán:**
  * Tiền mặt (Cash).
  * Chuyển khoản ngân hàng / Mã QR (Bank Transfer / QR Code).
* **Tính toán tiền:**
  * Gợi ý số tiền khách đưa (ví dụ: 50k, 100k, 200k, 500k hoặc đúng số tiền).
  * Tự động tính tiền thừa trả lại khách.
* **Xác nhận thanh toán:**
  * Đổi trạng thái đơn hàng sang `Đã thanh toán` (`completed`).
  * In/Hiển thị hóa đơn bán hàng.

### 2.5. Dashboard & Báo Cáo (Real-time Analytics)
* **Chỉ số kinh doanh trong ngày:**
  * Tổng doanh thu hôm nay.
  * Số lượng đơn hàng hôm nay.
  * Giá trị trung bình/đơn hàng (Doanh thu / Số đơn).
* **Món bán chạy (Top Selling Products):**
  * Biểu đồ/Danh sách các món được gọi nhiều nhất trong ngày/tuần.

### 2.6. Lịch Sử Đơn Hàng (Order History)
* **Danh sách đơn hàng:**
  * Mã đơn (Order Code), Thời gian tạo, Nhân viên thực hiện, Bàn/Mang đi, Tổng tiền, Phương thức thanh toán, Trạng thái đơn.
* **Chi tiết đơn hàng:**
  * Xem danh sách món, size, topping, ghi chú và lịch sử thanh toán.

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
* **Tốc độ:** Hạn chế các hiệu ứng chuyển trang/animation rườm rà. Thao tác thêm món vào giỏ hàng phải tức thì (< 100ms UI response).
* **Trạng thái ứng dụng (UX Feedback):**
  * Loading skeletons cho danh sách món & đơn hàng.
  * Empty state rõ ràng khi giỏ hàng trống hoặc không tìm thấy món.
  * Error state hiển thị thông báo toast/alert thân thiện khi mất kết nối hoặc lỗi thanh toán.
* **Đa thiết bị:** Responsive chuẩn trên Desktop (1920x1080, 1366x768) và Tablet (iPad 10.2", Android Tablet 10").

---

## 4. Khả Năng Mở Rộng Trong Tương Lai (Future Scalability)
Thiết kế dữ liệu và kiến trúc sẵn sàng tích hợp các mô hình nâng cao:
1. **Quản lý Kho & Nguyên liệu (Inventory & Ingredients):** Trừ tồn kho tự động khi bán món.
2. **Công thức món (BOM / Recipe Management):** Định lượng nguyên liệu cho từng món/size.
3. **Quản lý Giá vốn & Lợi nhuận (COGS & Profit Margin).**
4. **Hệ thống Khách hàng thân thiết (Loyalty & Membership):** Tích điểm, xếp hạng thành viên, voucher.
5. **Báo cáo chuyên sâu & AI Assistant:** Gợi ý xu hướng bán hàng, dự báo nhập hàng bằng AI.
