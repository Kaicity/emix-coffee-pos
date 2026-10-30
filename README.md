# ☕ E-MIX COFFEE POS - HỆ THỐNG QUẢN LÝ BÁN HÀNG & ĐIỀU PHỐI QUÁN CAFE

> **Tài liệu hướng dẫn cài đặt, cấu hình cơ sở dữ liệu và vận hành bàn giao đa thiết bị dành cho Quản trị viên (Administrator).**

---

## 📑 MỤC LỤC

1. [Tổng Quan Hệ Thống](#1-tổng-quan-hệ-thống)
2. [Yêu Cầu Hệ Thống & Chuẩn Bị Môi Trường](#2-yêu-cầu-hệ-thống--chuẩn-bị-môi-trường)
3. [Cấu Hình Biến Môi Trường (.env.local)](#3-cấu-hình-biến-môi-trường-envlocal)
4. [Cài Đặt & Khởi Tạo Database (emix_coffee_db_final.sql)](#4-cài-đặt--khởi-tạo-database-emix_coffee_db_finalsql)
   - [4.1. Thực thi script database hợp nhất](#41-thực-thi-script-database-hợp-nhất)
   - [4.2. Dữ liệu seed bắt buộc & Dữ liệu thực đơn mẫu](#42-dữ-liệu-seed-bắt-buộc--dữ-liệu-thực-đơn-mẫu)
   - [4.3. Thiết lập tài khoản Quản trị viên (Admin) đầu tiên](#43-thiết-lập-tài-khoản-quản-trị-viên-admin-đầu-tiên)
5. [Hướng Dẫn Triển Khai & Bàn Giao Đa Thiết Bị](#5-hướng-dẫn-triển-khai--bàn-giao-đa-thiết-bị)
   - [5.1. Trạm 1: Máy tính / Tablet Quầy Thu Ngân (POS Counter)](#51-trạm-1-máy-tính--tablet-quầy-thu-ngân-pos-counter)
   - [5.2. Trạm 2: Màn hình Quầy Pha Chế (Barista KDS Screen)](#52-trạm-2-màn-hình-quầy-pha-chế-barista-kds-screen)
   - [5.3. Trạm 3: Tablet Điểm Danh Chấm Công (Face AI & PIN Check-in)](#53-trạm-3-tablet-điểm-danh-chấm-công-face-ai--pin-check-in)
   - [5.4. Trạm 4: Máy tính Quản Lý & Báo Cáo (Admin PC / Laptop)](#54-trạm-4-máy-tính-quản-lý--báo-cáo-admin-pc--laptop)
   - [5.5. Cấu hình Máy in Hóa đơn Nhiệt K80 & Ngăn kéo tiền mặt](#55-cấu-hình-máy-in-hóa-đơn-nhiệt-k80--ngăn-kéo-tiền-mặt)
6. [Quy Trình Vận Hành & Hướng Dẫn Sử Dụng](#6-quy-trình-vận-hành--hướng-dẫn-sử-dụng)
   - [6.1. Đầu ca: Mở két tiền & Bàn giao ca](#61-đầu-ca-mở-két-tiền--bàn-giao-ca)
   - [6.2. Trong ca: Order tại quầy & Thanh toán](#62-trong-ca-order-tại-quầy--thanh-toán)
   - [6.3. Pha chế: Điều phối hàng đợi KDS](#63-pha-chế-điều-phối-hàng-đợi-kds)
   - [6.4. Quản lý Thực đơn & Định lượng công thức món (BOM)](#64-quản-lý-thực-đơn--định-lượng-công-thức-món-bom)
   - [6.5. Quản lý Kho & Tồn kho tự động](#65-quản-lý-kho--tồn-kho-tự-động)
   - [6.6. Báo cáo Tài chính, Giá vốn (COGS) & Lợi nhuận gộp](#66-báo-cáo-tài-chính-giá-vốn-cogs--lợi-nhuận-gộp)
   - [6.7. Quản lý Nhân sự, Phân ca tuần & Chấm công](#67-quản-lý-nhân-sự-phân-ca-tuần--chấm-công)
   - [6.8. Cuối ca: Kiểm đếm tiền & Chốt két bàn giao](#68-cuối-ca-kiểm-đếm-tiền--chốt-két-bàn-giao)
7. [Lệnh Khởi Chạy & Hướng Dẫn Tự Động Khởi Động (PM2 / Windows)](#7-lệnh-khởi-chạy--hướng-dẫn-tự-động-khởi-động-pm2--windows)
8. [Xử Lý Sự Cố Thường Gặp (Troubleshooting & FAQs)](#8-xử-lý-sự-cố-thường-gặp-troubleshooting--faqs)

---

## 1. TỔNG QUAN HỆ THỐNG

**E-Mix Coffee POS** là phần mềm quản lý bán hàng và vận hành quán Cafe chuyên nghiệp theo mô hình **Fast-Casual / Counter Service**:
- **Quy trình phục vụ:** Khách gọi món và thanh toán tại quầy ➔ Nhận hóa đơn in kèm **Mã thẻ rung (Pager #)** hoặc **Số thứ tự gọi (Queue #)** ➔ Quầy Bar pha chế nhận đơn Realtime ➔ Khi xong món, Barista kích hoạt chuông rung / gọi số ➔ Khách nhận nước tại quầy nhận.
- **Không quản lý sơ đồ bàn:** Tối giản quy trình, tối đa tốc độ ra món trong giờ cao điểm.
- **Đồng bộ thời gian thực (Realtime):** Mọi đơn hàng từ quầy POS được chuyển tức thì sang màn hình bếp KDS dưới 100ms mà không cần tải lại trang.
- **Quản lý khép kín:** Tích hợp sâu giữa Bán hàng POS ➔ Tự động trừ kho nguyên liệu theo gram/ml ➔ Tính toán giá vốn COGS ➔ Báo cáo biên lợi nhuận thời gian thực.
- **Công nghệ cốt lõi:**
  - **Frontend:** Next.js (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui.
  - **State Management:** Zustand (POS Cart Store độc lập, siêu tốc).
  - **Backend & Database:** Supabase PostgreSQL, Supabase Realtime WebSocket, Supabase Storage, Supabase Auth.
  - **Bảo mật & Phân quyền:** Row Level Security (RLS), RBAC 10 Modules x 4 Actions, Security Definer Functions.
  - **Trí tuệ nhân tạo:** Face-api.js (nhận diện khuôn mặt nhân viên chấm công trực tiếp bằng camera trên trình duyệt).

---

## 2. YÊU CẦU HỆ THỐNG & CHUẨN BỊ MÔI TRƯỜNG

### 2.1. Yêu cầu phần cứng máy chủ / trạm chính
- **Bộ vi xử lý (CPU):** Intel Core i3 / AMD Ryzen 3 trở lên (khuyên dùng i5 hoặc tương đương cho trạm chính).
- **Bộ nhớ (RAM):** Tối thiểu 8 GB RAM (khuyên dùng 16 GB nếu chạy máy chủ cục bộ kèm màn hình POS).
- **Ổ cứng:** Ổ cứng SSD còn trống tối thiểu 20 GB.
- **Hệ điều hành:** Windows 10/11, macOS, hoặc Ubuntu Linux 22.04 LTS.

### 2.2. Yêu cầu phần mềm cài đặt sẵn
1. **Node.js:** Phiên bản **v18.18.0** trở lên (Khuyên dùng **Node.js v20 LTS**).
   - Kiểm tra bằng lệnh: `node -v`
2. **npm:** Đi kèm Node.js (phiên bản 9.x hoặc 10.x trở lên).
   - Kiểm tra bằng lệnh: `npm -v`
3. **Trình duyệt Web:** Google Chrome hoặc Microsoft Edge bản mới nhất trên toàn bộ các trạm máy.
4. **Tài khoản Supabase:** Dự án Supabase Cloud ([supabase.com](https://supabase.com)) hoặc Supabase Local (Docker).

---

## 3. CẤU HÌNH BIẾN MÔI TRƯỜNG (.env.local)

Tại thư mục gốc của dự án, tạo file `.env.local` với nội dung cấu hình như sau:

```env
# URL kết nối tới Supabase Project của bạn
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co

# Anon Public Key (Dùng cho Client Components và truy cập công khai an toàn qua RLS)
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Service Role Secret Key (BẮT BUỘC cho Quản trị viên để tạo tài khoản nhân sự và chạy Server Actions an toàn)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> [!IMPORTANT]
> **Cách lấy các khóa trên Supabase Dashboard:**
> 1. Truy cập vào **Supabase Dashboard** ➔ Chọn Project của bạn.
> 2. Vào mục **Project Settings** (biểu tượng bánh răng ở thanh bên trái) ➔ Chọn **API**.
> 3. Sao chép các trường:
>    - **Project URL** ➔ dán vào `NEXT_PUBLIC_SUPABASE_URL`.
>    - **Project API Keys ➔ `anon public`** ➔ dán vào `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
>    - **Project API Keys ➔ `service_role secret`** ➔ dán vào `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. CÀI ĐẶT & KHỞI TẠO DATABASE (emix_coffee_db_final.sql)

Toàn bộ cấu trúc cơ sở dữ liệu (từ bảng, khóa ngoại, chỉ mục, lưu trữ hình ảnh, hàm phân quyền đến chính sách bảo mật RLS) đã được đóng gói hoàn chỉnh trong file duy nhất:
👉 **`emix_coffee_db_final.sql`** (nằm ở thư mục gốc hoặc trong thư mục `supabase/emix_coffee_db_final.sql`).

### 4.1. Thực thi script database hợp nhất

1. Đăng nhập vào **Supabase Dashboard** của dự án.
2. Điều hướng đến mục **SQL Editor** ở thanh menu bên trái.
3. Bấm **New query** (Tạo câu truy vấn mới).
4. Mở file `emix_coffee_db_final.sql` trong dự án, copy toàn bộ nội dung và dán vào cửa sổ SQL Editor.
5. Nhấn nút **Run** (hoặc tổ hợp phím `Ctrl + Enter` / `Cmd + Enter`) để thực thi.
6. Khi thấy thông báo `Success. No rows returned`, toàn bộ 22 bảng, hệ thống phân quyền, bucket lưu ảnh và dữ liệu mẫu đã được tạo thành công!

---

### 4.2. Dữ liệu seed bắt buộc & Dữ liệu thực đơn mẫu

Khi thực thi `emix_coffee_db_final.sql`, hệ thống tự động phân tách 2 nhóm dữ liệu seed:

#### Nhóm 1: Dữ liệu BẮT BUỘC hệ thống (Mandatory System Seed)
*Đây là các dữ liệu tối thiểu hệ thống cần để vận hành, không được xóa:*
1. **Bảng vai trò (`roles`):**
   - `admin` (UUID: `11111111-1111-1111-1111-111111111111`): Quản trị viên toàn quyền.
   - `staff` (UUID: `22222222-2222-2222-2222-222222222222`): Nhân viên thu ngân / pha chế.
2. **Hệ thống 40 Quyền RBAC (`role_permissions`):**
   - Phân chia trên **10 Modules**: `pos`, `kitchen`, `orders`, `menu`, `inventory`, `recipes`, `reports`, `staff`, `shifts`, `cash_drawer`.
   - Mỗi module gồm **4 Hành động**: `view` (Xem), `create` (Thêm), `edit` (Sửa), `delete` (Xóa).
   - Admin sở hữu trọn vẹn 40 quyền (10x4).
   - Staff được gán sẵn các quyền vận hành chuẩn: Bán hàng, Màn hình pha chế, Tạo đơn hàng, Xem kho, Xem lịch ca và Mở/Chốt két ca bán hàng.
3. **Danh mục 3 Ca làm việc tiêu chuẩn (`work_shifts`):**
   - `Ca Sáng`: 06:00:00 - 14:00:00.
   - `Ca Chiều`: 14:00:00 - 18:00:00.
   - `Ca Tối`: 18:00:00 - 22:00:00.
4. **Trạm điểm danh duy nhất (`checkin_sessions`):**
   - Khởi tạo slot `station_id = 'pos_main'` giúp tính năng quét mã QR / Điểm danh nhận diện khuôn mặt hoạt động ổn định chống race-condition.
5. **Storage Bucket `product-images`:**
   - Dung lượng tối đa 5 MB / ảnh, cấp quyền truy cập đọc công khai và quyền upload cho tài khoản nhân sự.

#### Nhóm 2: Dữ liệu Thực đơn & Kho mẫu khởi tạo (Starter Menu & Inventory)
*Dành cho quản trị viên thử nghiệm luồng nghiệp vụ hoặc dùng làm mẫu trước khi đổi thực đơn riêng của quán:*
- 6 Danh mục mẫu: Cà phê, Trà trái cây, Matcha, Đá xay, Nước khác, Bánh ngọt.
- 14 Món ăn & thức uống thông dụng kèm hình ảnh đẹp chuẩn Unsplash.
- 3 Size chuẩn hóa: Size S (Nhỏ), Size M (Vừa), Size L (Lớn).
- 5 Topping thịnh hành: Trân châu đen, Foam cheese, Thạch củ năng, Shot Espresso, Kem bông whipping.
- 15 Nguyên vật liệu cơ bản kèm giá vốn và tồn kho ban đầu để thử nghiệm trừ kho tự động.

---

### 4.3. Thiết lập tài khoản Quản trị viên (Admin) đầu tiên

Sau khi chạy database, bạn cần gắn tài khoản đăng nhập Supabase đầu tiên với vai trò Quản trị viên:

**Bước 1: Tạo tài khoản xác thực trong Supabase**
- Vào **Supabase Dashboard** ➔ **Authentication** ➔ **Users** ➔ Bấm **Add User** (Create User).
- Nhập Email (Ví dụ: `admin@emixcoffee.vn`) và Mật khẩu (Ví dụ: `Admin@123456`).
- Tích chọn **Auto Confirm User?** (để không cần xác thực email).
- Bấm **Create User**.
- Tìm dòng tài khoản vừa tạo, nhấn nút copy tại cột **User UID** (dạng chuỗi `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).

**Bước 2: Gắn hồ sơ Admin trong SQL Editor**
- Mở tab **SQL Editor**, chạy câu lệnh sau (thay `PASTE-USER-UID-VÀO-ĐÂY` bằng UID bạn vừa copy):

```sql
INSERT INTO public.profiles (id, full_name, role, role_id, email, is_active, pin_code)
VALUES (
  'PASTE-USER-UID-VÀO-ĐÂY', 
  'Quản Trị Viên Hệ Thống', 
  'admin', 
  '11111111-1111-1111-1111-111111111111', 
  'admin@emixcoffee.vn', 
  TRUE, 
  '999999'
)
ON CONFLICT (id) DO UPDATE SET
  role = 'admin',
  role_id = '11111111-1111-1111-1111-111111111111',
  is_active = TRUE;
```

Bây giờ bạn đã có thể truy cập hệ thống tại `/login` với email và mật khẩu trên để bắt đầu vận hành!

---

## 5. HƯỚNG DẪN TRIỂN KHAI & BÀN GIAO ĐA THIẾT BỊ

Hệ thống E-Mix Coffee POS hỗ trợ triển khai linh hoạt trên nhiều máy tính, máy tính bảng và màn hình khác nhau trong cùng một mạng quán:

```
                          ┌───────────────────────────┐
                          │   Supabase Cloud / Server │
                          │  (Database, Auth, Storage)│
                          └─────────────┬─────────────┘
                                        │ WebSocket Realtime / HTTPS
                 ┌──────────────────────┼──────────────────────┐
                 │                      │                      │
                 ▼                      ▼                      ▼
       [ Trạm 1: Thu Ngân POS ] [ Trạm 2: Pha Chế KDS ] [ Trạm 3: Điểm Danh ]
       - URL: /pos              - URL: /kitchen         - URL: /checkin
       - Máy in bill K80        - Màn hình Barista      - Camera nhận diện Face
       - Ngăn kéo đựng tiền     - Âm thanh chuông báo   - Quét mã QR / PIN
```

### 5.1. Trạm 1: Máy tính / Tablet Quầy Thu Ngân (POS Counter)
- **Thiết bị:** Máy POS All-in-one màn hình cảm ứng hoặc PC/Laptop/iPad đặt tại quầy thu ngân.
- **Đường dẫn truy cập:** `http://<IP-MAY-CHU>:3000/pos` (hoặc domain production của quán).
- **Tài khoản đăng nhập:** Đăng nhập bằng tài khoản Staff của nhân viên thu ngân.
- **Thao tác thiết lập:**
  1. Mở trình duyệt Chrome/Edge và đăng nhập vào hệ thống.
  2. Bấm phím **F11** để đưa trình duyệt về chế độ **Toàn màn hình (Fullscreen)** giúp tối ưu không gian chạm cảm ứng.
  3. Kết nối máy in hóa đơn nhiệt qua cổng USB hoặc mạng LAN.

---

### 5.2. Trạm 2: Màn hình Quầy Pha Chế (Barista KDS Screen)
- **Thiết bị:** Tablet 10-12 inch hoặc màn hình treo tường kết nối Mini PC tại khu vực quầy Bar/Bếp.
- **Đường dẫn truy cập:** `http://<IP-MAY-CHU>:3000/kitchen`.
- **Tài khoản đăng nhập:** Tài khoản Staff (có quyền `kitchen.view`, `kitchen.edit`).
- **Thao tác thiết lập:**
  1. Mở trang `/kitchen` và nhấn **F11** toàn màn hình.
  2. **Bật âm thanh trình duyệt:** Nhấp chuột một lần vào bất kỳ điểm nào trên trang để trình duyệt cho phép phát âm thanh thông báo "Ting ting" khi có đơn hàng mới từ quầy POS đẩy sang.
  3. Barista không cần bấm F5; các đơn hàng tự động xuất hiện và đổi cột ngay khi có biến động.

---

### 5.3. Trạm 3: Tablet Điểm Danh Chấm Công (Face AI & PIN Check-in)
- **Thiết bị:** Máy tính bảng đặt tại cửa ra vào của nhân viên hoặc ngay tại trạm thu ngân hướng về phía nhân viên.
- **Đường dẫn truy cập:** `http://<IP-MAY-CHU>:3000/checkin` (Trang công khai, không yêu cầu đăng nhập mật khẩu).
- **Thao tác thiết lập:**
  1. Khi mở trang lần đầu, trình duyệt sẽ hiển thị thông báo popup yêu cầu quyền: **"emix-pos wants to use your camera"**. Chọn **Allow (Cho phép)**.
  2. Hệ thống sẽ tự động nạp mô hình AI nhận diện khuôn mặt và kích hoạt camera.
  3. Nhân viên chỉ cần đứng trước camera trong 1-2 giây hoặc chuyển sang tab **Nhập mã PIN 6 số** để check-in vào ca làm việc.

---

### 5.4. Trạm 4: Máy tính Quản Lý & Báo Cáo (Admin PC / Laptop)
- **Thiết bị:** Máy tính cá nhân của Chủ quán hoặc Quản lý chi nhánh.
- **Đường dẫn truy cập:** Truy cập toàn bộ hệ thống (`/dashboard`, `/staff`, `/inventory`, `/menu/products`, `/staff/shifts`, `/staff/drawer-shifts`).
- **Tài khoản đăng nhập:** Tài khoản `Admin`.
- **Nhiệm vụ quản trị:** Thiết lập menu, nhập kho, định lượng BOM, xem báo cáo doanh thu & lãi gộp, xếp lịch ca tuần và kiểm toán tiền két.

---

### 5.5. Cấu hình Máy in Hóa đơn Nhiệt K80 & Ngăn kéo tiền mặt

Hệ thống được thiết kế tối ưu cho chuẩn giấy in nhiệt **K80 (khổ 80mm)**:
1. **Cài đặt Driver máy in:** Cài đặt Driver chính hãng của máy in hóa đơn nhiệt (Xprinter, Epson, Bixolon, Birch,...).
2. **Cấu hình trên hộp thoại in của Chrome/Edge (Print Dialog):**
   - **Destination (Máy in):** Chọn đúng máy in hóa đơn K80.
   - **Pages:** All.
   - **Layout:** Portrait (Dọc).
   - **Paper size (Khổ giấy):** Chọn `80mm x 297mm` hoặc `Roll Paper 80x297mm` (hoặc `Continuous`).
   - **Margins (Căn lề):** Chọn **None** (Không lề) hoặc **Minimum**.
   - **Options:** Bỏ tích mục *Headers and footers* (để không in ngày giờ và URL trang web).
   - Tích chọn mục *Background graphics* (nếu muốn in sắc nét logo hoặc mã QR).
3. **Cấu hình Ngăn kéo đựng tiền (Cash Drawer):**
   - Cắm dây giắc RJ11 từ ngăn kéo tiền mặt vào cổng RJ11 phía sau máy in nhiệt.
   - Trong cài đặt máy in (Printer Properties ➔ Device Settings): chọn *Cash Drawer 1: Open before printing* (hoặc *Open after printing*). Mỗi khi quầy POS in hóa đơn tiền mặt, két sẽ tự động bật mở.

---

## 6. QUY TRÌNH VẬN HÀNH & HƯỚNG DẪN SỬ DỤNG

### 6.1. Đầu ca: Mở két tiền & Bàn giao ca
1. Nhân viên thu ngân đăng nhập vào hệ thống ➔ Chuyển đến mục **Két Tiền & Chốt Ca** (`/staff/drawer-shifts`) hoặc hệ thống tự nhắc khi vào `/pos`.
2. Bấm nút **Mở Ca Bán Hàng**.
3. Chọn ca làm việc tương ứng (Ca sáng / Ca chiều / Ca tối).
4. Nhập số **Tiền mặt đầu ca (Opening Cash Float)** đang có sẵn trong hộc tiền (ví dụ: 1.000.000đ tiền thối).
5. Xác nhận mở ca để bắt đầu phiên bán hàng.

### 6.2. Trong ca: Order tại quầy & Thanh toán
1. Mở giao diện **Bán Hàng POS** (`/pos`):
   - Chọn Danh mục bên trên (Cà phê, Trà, Matcha,...).
   - Tìm kiếm nhanh món ăn bằng ô tìm kiếm có nút xóa nhanh (Clear).
   - Click vào món để mở **Modal tùy chọn:**
     - Chọn kích cỡ: Size S (Nhỏ), Size M (Vừa), Size L (Lớn).
     - Chọn Topping: Trân châu, Kem cheese, Thạch,...
     - Ghi chú riêng: Chọn nhanh "Ít đá", "Không đường" hoặc gõ tùy ý.
     - Bấm **Thêm vào đơn hàng**.
2. **Điều chỉnh đơn hàng:**
   - Chọn loại đơn: **☕ Uống tại quán** hoặc **🛍️ Mang đi**.
   - Nhập **Mã thẻ rung** phát cho khách (Ví dụ: `Thẻ #05`) hoặc để trống để hệ thống tự cấp **Số thứ tự gọi (Queue #)**.
3. **Thanh toán:**
   - Bấm nút **Thanh Toán (F9)**.
   - Chọn phương thức:
     - **Tiền mặt:** Chọn các mệnh giá gợi ý hoặc nhập số tiền khách đưa. Màn hình tự tính chính xác số tiền thừa trả lại khách.
     - **Chuyển khoản:** Màn hình hiển thị mã VietQR động đúng số tiền đơn hàng để khách quét nhanh bằng app ngân hàng.
   - Bấm **Hoàn tất thanh toán & In hóa đơn**. Phiếu in hóa đơn K80 nổi bật số thẻ rung/số thứ tự để khách và quầy Bar nhận diện.

### 6.3. Pha chế: Điều phối hàng đợi KDS
1. Tại quầy pha chế (`/kitchen`), đơn hàng vừa thanh toán lập tức xuất hiện ở cột **Chờ pha chế (Màu vàng cam)**.
2. Thao tác 1-chạm của Barista:
   - Khi bắt đầu làm: Bấm **Bắt đầu pha chế** ➔ Đơn chuyển sang cột **Đang pha chế (Màu xanh dương)**.
   - Khi pha chế xong: Bấm **Xong & Bấm chuông** ➔ Đơn chuyển sang cột **Sẵn sàng nhận nước (Màu xanh lá)**, nhân viên bấm chuông rung hoặc gọi số mời khách ra lấy nước.
   - Khi khách trả thẻ và lấy nước: Bấm **Đã giao nước** ➔ Đơn chuyển sang hoàn tất.

### 6.4. Quản lý Thực đơn & Định lượng công thức món (BOM)
1. Truy cập **Quản Lý Menu** ➔ **Món Ăn** (`/menu/products`):
   - Thêm món mới, tải ảnh món trực tiếp lên Storage, thiết lập bảng giá.
   - Thiết lập giá riêng theo Size S, M, L và các loại Topping ăn kèm.
2. Thiết lập **Định Lượng Công Thức (BOM)**:
   - Bấm vào biểu tượng chiếc cân (Công thức) trên từng món.
   - Thiết lập định lượng nguyên liệu cần dùng cho từng Size:
     *Ví dụ: 1 ly Cà phê sữa Size M gồm: 25g Hạt Robusta, 35g Sữa đặc, 1 Ly nhựa 500ml, 1 Ống hút.*
   - Hệ thống tự động tính giá vốn tiêu chuẩn của ly nước dựa theo giá nhập nguyên liệu hiện tại.

### 6.5. Quản lý Kho & Tồn kho tự động
1. Truy cập **Kho Nguyên Liệu** (`/inventory`):
   - Theo dõi số lượng tồn thực tế của từng nguyên liệu theo đơn vị chuẩn (gram, ml, cái, lon).
   - Hệ thống tự động cảnh báo đổi màu khi nguyên liệu chạm ngưỡng tồn tối thiểu.
2. **Nghiệp vụ kho:**
   - **Nhập kho:** Ghi nhận số lượng và đơn giá nhập từ nhà cung cấp.
   - **Kiểm kê & Điều chỉnh:** Cân chỉnh số liệu thực tế định kỳ, ghi nhận hao hụt hoặc đổ vỡ.
   - **Tự động trừ kho:** Mỗi khi một đơn hàng thanh toán thành công tại quầy POS, hệ thống tự động trừ kho nguyên liệu tương ứng theo công thức BOM đã cài đặt.
   - **Tự động hoàn kho:** Nếu hủy đơn hàng, lượng nguyên liệu của đơn sẽ được tự động hoàn trả lại kho.

### 6.6. Báo cáo Tài chính, Giá vốn (COGS) & Lợi nhuận gộp
1. Truy cập **Báo Cáo Dashboard** (`/dashboard`):
   - Bộ lọc **DateRangePicker** linh hoạt: Hôm nay, Hôm qua, 7 ngày qua, Tuần này, Tháng này hoặc khoảng ngày tùy chọn.
   - Tính năng **So sánh kỳ trước** giúp đánh giá tỷ lệ tăng trưởng doanh thu.
   - Biểu đồ phân tích tài chính đa chiều: **Doanh thu thuần**, **Tổng giá vốn hàng bán (COGS)** và **Lợi nhuận gộp**.
2. **Phân tích lợi nhuận theo món:**
   - Xem biên lợi nhuận (%) của từng món ăn và danh mục.
   - Nút **Xuất dữ liệu** mở hộp thoại chuyên nghiệp: xem trước số dòng dữ liệu, tùy chọn các sheet cần xuất và tải về file **Excel (.xlsx)** hoặc **CSV**.

### 6.7. Quản lý Nhân sự, Phân ca tuần & Chấm công
1. **Hồ sơ nhân viên (`/staff`):**
   - Admin tạo tài khoản nhân viên mới (Email, Mật khẩu, Tên, Số điện thoại, Mã PIN 6 số).
   - Đăng ký khuôn mặt Face AI: Nhân viên nhìn vào webcam để hệ thống chụp và trích xuất vector đặc trưng lưu vào cơ sở dữ liệu.
   - Bảng phân quyền chi tiết **Role & User Permissions**: bật/tắt độc lập 40 quyền trên 10 module cho từng nhân sự.
2. **Phân ca hàng tuần (`/staff/shifts` - Weekly Roster):**
   - Quản lý xếp lịch làm việc cho từng nhân viên theo ca (Sáng, Chiều, Tối) từ Thứ 2 đến Chủ nhật.
3. **Bảng công tháng (`/staff/attendance`):**
   - Theo dõi chi tiết lịch sử Check-in / Check-out, số giờ làm việc thực tế, thống kê đi trễ, về sớm.
   - Hỗ trợ Quản lý bổ sung hoặc điều chỉnh giờ công thủ công nếu nhân viên quên điểm danh.

### 6.8. Cuối ca: Kiểm đếm tiền & Chốt két bàn giao
1. Cuối ngày hoặc khi hết ca làm việc, nhân viên thu ngân vào mục **Két Tiền & Chốt Ca** (`/staff/drawer-shifts`) ➔ Bấm **Chốt Két Đóng Ca**.
2. **Bảng kê kiểm đếm mệnh giá tiền mặt:**
   - Nhân viên chỉ cần nhập số tờ của từng mệnh giá có trong két (500k, 200k, 100k, 50k, 20k, 10k, 5k, 2k, 1k).
   - Hệ thống tự động tính tổng tiền mặt thực tế đã kiểm đếm.
3. **Đối soát doanh thu tự động:**
   - Hệ thống tự động đối chiếu:
     $$\text{Doanh thu tiền mặt hệ thống} + \text{Tiền đầu ca} \longleftrightarrow \text{Tiền mặt thực tế đếm}$$
   - Tính toán ra số **Tiền chênh lệch (Thừa hoặc Thiếu)**.
4. Bấm **Xác nhận đóng ca & In biên bản bàn giao** để Quản lý và Thu ngân ký nhận.

---

## 7. LỆNH KHỞI CHẠY & HƯỚNG DẪN TỰ ĐỘNG KHỞI ĐỘNG (PM2 / WINDOWS)

### 7.1. Các lệnh cơ bản

```bash
# 1. Cài đặt các thư viện cần thiết
npm install

# 2. Chạy môi trường phát triển (Development)
npm run dev
# Mở trình duyệt tại: http://localhost:3000

# 3. Biên dịch bản đóng gói Production
npm run build

# 4. Chạy ứng dụng Production Server
npm start
```

---

### 7.2. Cấu hình tự động khởi động cùng Windows cho máy POS (Production Deployment)

Để máy POS khi bật nguồn sẽ tự động mở phần mềm bán hàng mà nhân viên không cần gõ lệnh:

#### Setup ứng dụng trên window: Sử dụng PM2 (Khuyến nghị cho độ ổn định cao)
1. Cài đặt PM2 toàn cục:
   ```bash
   npm install -g pm2
   npm install -g pm2-windows-startup
   ```
2. Cấu hình tự khởi động cùng Windows:
   ```bash
   pm2-startup install
   ```
3. Build và khởi chạy ứng dụng:
   ```bash
   cd /d D:\emix-coffee-pos
   npm run build
   pm2 start cmd.exe --name emix-pos --cwd "D:\emix-coffee-pos" -- /c "npm.cmd start"
   pm2 list
   pm2 save
   ```
*Từ nay, mỗi khi mở máy tính, hệ thống POS sẽ tự động chạy ngầm ở cổng 3000.*

#### Otion Kiosk mở ứng dụng tự động trên window (Tạo Shortcut tự động mở Kiosk Chrome khi mở máy)
1. Tạo một file `start-pos.bat` trên màn hình Desktop:
   ```bat
   @echo off
   start msedge.exe --kiosk "http://localhost:3000"
   ```
2. Nhấn tổ hợp phím `Windows + R`, gõ `shell:startup` rồi nhấn Enter.
3. Kéo shortcut của file `start-pos.bat` vào thư mục Startup này. Khi bật máy tính, màn hình bán hàng sẽ tự động hiện lên toàn màn hình.

---

## 8. XỬ LÝ SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING & FAQS)

### Q1: Màn hình Barista (KDS) không tự cập nhật đơn mới khi quầy POS thanh toán?
- **Nguyên nhân:** Bảng `orders` chưa được thêm vào Supabase Realtime Publication.
- **Khắc phục:** Mở Supabase SQL Editor và chạy lệnh:
  ```sql
  ALTER PUBLICATION supabase_realtime ADD TABLE orders;
  ```

---

### Q2: Máy in bill K80 in ra bị chữ quá nhỏ hoặc bị cắt lề một bên?
- **Nguyên nhân:** Khổ giấy in trong hộp thoại trình duyệt chưa được đặt về đúng khổ 80mm.
- **Khắc phục:**
  1. Trong cửa sổ Print của trình duyệt, chọn **More settings**.
  2. Tại mục **Paper size**, chọn đúng `80mm x 297mm` hoặc `Roll Paper 80mm`.
  3. Tại mục **Margins**, chuyển thành **None**.

---

### Q3: Trạm điểm danh báo lỗi "Không thể truy cập camera"?
- **Nguyên nhân:** 
  1. Bạn chưa bấm "Allow" cấp quyền truy cập camera trên trình duyệt.
  2. Trình duyệt chặn camera vì truy cập qua địa chỉ IP mạng LAN không có HTTPS.
- **Khắc phục:**
  - Nếu truy cập từ thiết bị khác qua mạng nội bộ, hãy mở cờ bảo mật của Chrome:
    Truy cập `chrome://flags/#unsafely-treat-insecure-origin-as-secure` ➔ Nhập địa chỉ trạm POS (Vd: `http://192.168.1.50:3000`) ➔ Chọn **Enabled** ➔ Khởi động lại trình duyệt.

---

### Q4: Quản trị viên tạo tài khoản nhân viên mới báo lỗi "Lỗi tạo tài khoản đăng nhập"?
- **Nguyên nhân:** Chưa cấu hình biến môi trường `SUPABASE_SERVICE_ROLE_KEY` trong file `.env.local`.
- **Khắc phục:** Lấy `service_role secret key` từ Supabase Dashboard (Settings ➔ API) và điền vào `.env.local`, sau đó khởi động lại server (`npm run dev` hoặc `pm2 restart emix-pos`).

---

### Q5: Nhân viên đăng nhập vào hệ thống bị báo "Bạn không có quyền truy cập"?
- **Nguyên nhân:** Tài khoản nhân viên chưa được gán quyền cho module đó trong ma trận phân quyền.
- **Khắc phục:** Đăng nhập bằng tài khoản Quản trị viên (Admin) ➔ Vào mục **Nhân Sự** (`/staff`) ➔ Tìm nhân viên đó ➔ Bật các quyền tương ứng tại bảng **Phân Quyền**.

---

**© 2026 E-Mix Coffee POS. All Rights Reserved.**
