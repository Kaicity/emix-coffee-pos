# E-MIX COFFEE POS - PHASED IMPLEMENTATION PLAN & DETAILED CHECKLIST

## Phase 1: Khởi Tạo Dự Án, Cấu Hình Tech Stack & Supabase Database
- [x] **Task 1.1: Khởi tạo dự án Next.js App Router & UI Dependencies**
  - [x] Khởi tạo ứng dụng Next.js với TypeScript, Tailwind CSS, App Router (`npx create-next-app@latest`).
  - [x] Cài đặt & cấu hình `shadcn/ui` components (Button, Card, Dialog, Select, Input, Badge, Toast, Tabs, Table, DropdownMenu, Avatar, Skeleton).
  - [x] Cài đặt Lucide React icons, Zustand, Zod, React Hook Form, Supabase SSR libraries (`@supabase/supabase-js`, `@supabase/ssr`).
  - [x] Thiết lập font chữ Inter / Outfit từ Google Fonts, cấu hình màu sắc thương hiệu Coffee trong `tailwind.config.js` & `app/globals.css`.

- [x] **Task 1.2: Cấu hình Supabase Client & Environment Variables**
  - [x] Tạo file `.env.local` với `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - [x] Xây dựng Client Utilities: `lib/supabase/client.ts` (cho Client Components) và `lib/supabase/server.ts` (cho Server Components & Actions).
  - [x] Viết TypeScript types cho Database schema (`types/database.types.ts`).

- [x] **Task 1.3: Thiết kế & Khởi tạo SQL Database Schema trên Supabase**
  - [x] Tạo script migration SQL `supabase/migrations/20260921000000_init_pos_schema.sql`:
    - [x] Enum types: `user_role`, `table_status`, `order_status`, `order_type`, `payment_method`.
    - [x] Bảng `profiles` (id, full_name, role, phone, avatar_url).
    - [x] Bảng `categories` (id, name, slug, display_order, is_active).
    - [x] Bảng `products` (id, category_id, name, description, base_price, image_url, is_active).
    - [x] Bảng `product_sizes` (id, product_id, name, price_adjustment, is_default).
    - [x] Bảng `toppings` (id, name, price, is_active).
    - [x] Bảng `product_toppings` (product_id, topping_id).
    - [x] Bảng `tables` (id, name, area, status).
    - [x] Bảng `orders` (id, order_code, table_id, staff_id, order_type, status, subtotal, discount, total_amount, note).
    - [x] Bảng `order_items` (id, order_id, product_id, product_name, size_name, size_price, unit_price, quantity, total_price, note).
    - [x] Bảng `order_item_toppings` (id, order_item_id, topping_id, topping_name, topping_price).
    - [x] Bảng `payments` (id, order_id, payment_method, amount_paid, change_given, transaction_ref, paid_at).

- [x] **Task 1.4: Cấu hình RLS Policies & Seed Dữ liệu Ban Đầu**
  - [x] Viết RLS policies cho phép Nhân viên/Admin đọc dữ liệu danh mục & món ăn.
  - [x] Viết RLS policies quản lý đơn hàng & thanh toán cho Staff/Admin.
  - [x] Tạo script seed SQL `supabase/seed.sql`:
    - [x] Seed 6 Danh mục mẫu: *Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh*.
    - [x] Seed Món ăn mẫu cho từng danh mục kèm Size (S, M, L) và Topping (Trân châu đen, Kem cheese, Thạch củ năng,...).
    - [x] Seed 10 Bàn ăn (Bàn 01 -> Bàn 10) + Bàn "Mang đi".
    - [x] Seed tài khoản Admin & Staff mẫu.

---

## Phase 2: Xác Thực & Phân Quyền Người Dùng (Auth & RBAC)
- [x] **Task 2.1: Trang Đăng Nhập (Login Page UI Tiếng Việt)**
  - [x] Xây dựng `app/login/page.tsx` giao diện hiện đại, nút bấm lớn thích hợp chạm cảm ứng.
  - [x] Form đăng nhập với Email / Password, kiểm tra Zod validation (`lib/validations/auth.ts`).
  - [x] Thao tác đăng nhập kết nối Supabase Auth `signInWithPassword`.
  - [x] Hiển thị thông báo lỗi bằng Tiếng Việt rõ ràng khi đăng nhập thất bại.

- [x] **Task 2.2: Cấu hình Middleware & Route Guards**
  - [x] Xây dựng `middleware.ts` tự động kiểm tra Supabase Session JWT.
  - [x] Phân quyền truy cập theo `role`:
    - [x] Tra cứu thông tin `profiles` dựa vào `user.id`.
    - [x] Quản lý (Admin): Được truy cập tất cả routes (`/pos`, `/tables`, `/orders`, `/menu`, `/dashboard`, `/staff`).
    - [x] Nhân viên (Staff): Chỉ truy cập `/pos`, `/tables`, `/orders`. Tự động chuyển hướng về `/pos` nếu cố vào trang Admin.

- [x] **Task 2.3: Layout Chung & Thanh Header Nhân Viên (App Shell)**
  - [x] Xây dựng `components/layout/Header.tsx` hiển thị tên nhân viên, vai trò (Admin / Staff), thời gian trực ca.
  - [x] Nút Chuyển đổi nhanh giữa màn hình POS, Sơ đồ bàn, Lịch sử đơn hàng, Dashboard.
  - [x] Nút Đăng xuất (`signOut`) kèm Modal xác nhận (`components/layout/LogoutModal.tsx`).

---

## Phase 3: Giao Diện POS Order Bán Hàng Trực Quan (Core POS UI)
- [x] **Task 3.1: Layout Màn Hình POS 2 Cột**
  - [x] Xây dựng `app/(dashboard)/pos/page.tsx` bố cục cố định màn hình (no page scrollbar).
  - [x] **Cột trái (65-70% width):** Khu vực Danh mục & Lưới Sản phẩm.
  - [x] **Cột phải (30-35% width):** Khu vực Giỏ hàng (Cart Sheet) & Tổng tiền.

- [x] **Task 3.2: Zustand POS Cart Store (`store/usePosCartStore.ts`)**
  - [x] Định nghĩa type `CartItem`: product, size, selectedToppings, quantity, note, itemTotalPrice.
  - [x] Implement state & actions:
    - [x] `selectedTableId`, `selectedTableName`, `orderType` ('dine_in' | 'takeaway').
    - [x] `addItem(item)`: Tự động gom nhóm nếu cùng Món + cùng Size + cùng Topping + cùng Ghi chú, hoặc thêm dòng mới.
    - [x] `updateQuantity(cartItemId, delta)`: Tăng/giảm số lượng món. Tự động xóa nếu qty = 0.
    - [x] `removeItem(cartItemId)`: Xóa món khỏi order.
    - [x] `clearCart()`: Xóa sạch giỏ hàng sau khi hoàn thành đơn hoặc hủy đơn.
    - [x] Selectors tính toán: `subtotal`, `totalAmount`, `totalItemsCount`.

- [x] **Task 3.3: Component Danh Mục & Lưới Món Ăn**
  - [x] `components/pos/CategoryTabs.tsx`: Thanh cuộn ngang chọn danh mục (Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh). Nút active nổi bật.
  - [x] `components/pos/ProductSearch.tsx`: Ô tìm kiếm nhanh món ăn theo tên.
  - [x] `components/pos/ProductCard.tsx`: Card hiển thị hình ảnh sản phẩm, tên món, giá gốc, badge size sẵn có. Click vào mở Modal hoặc thêm thẳng món mặc định.
  - [x] `components/pos/ProductGrid.tsx`: Hiển thị lưới món ăn responsive (3-4 cột trên Tablet/Desktop), Skeleton loading state và Empty state khi không có món.

- [x] **Task 3.4: Modal Tùy Chọn Món (Product Customization Modal)**
  - [x] `components/pos/ProductCustomizationModal.tsx`:
    - [x] Chọn Size: Hiển thị các nút Size (Size S, M, L) kèm giá chênh lệch (+5,000đ, +10,000đ).
    - [x] Chọn Topping: Đánh dấu chọn nhiều Topping (Trân châu, Cream, Thạch,...) kèm giá lẻ.
    - [x] Nhập Ghi chú món: Nút ghi chú nhanh ("Ít đá", "Không đá", "50% ngọt", "Không ngọt") + Input cho ghi chú tùy chỉnh.
    - [x] Chọn số lượng ban đầu (+ / -).
    - [x] Hiển thị tổng giá tạm tính của món đang chọn.
    - [x] Nút bấm lớn "Thêm vào đơn hàng".

- [x] **Task 3.5: Component Giỏ Hàng POS (Cart Sheet)**
  - [x] `components/pos/CartItemRow.tsx`: Dòng món trong giỏ hiển thị: Tên món, Size, Topping đã chọn, Ghi chú, Giá lẻ, Bộ nút tăng/giảm số lượng nhanh và nút Xóa.
  - [x] `components/pos/CartHeader.tsx`: Hiển thị thông tin Bàn đang chọn hoặc "Mang đi", nút Đổi bàn.
  - [x] `components/pos/CartFooter.tsx`: Hiển thị Tổng số lượng món, Tạm tính, Tổng tiền realtime và Nút bấm lớn "Thanh toán" (disabled nếu giỏ hàng trống).

---

## Phase 4: Quản Lý Bàn & Chuyển Bàn (Table Management)
- [ ] **Task 4.1: Component Sơ Đồ Bàn Trực Quan**
  - [ ] `components/tables/TableGrid.tsx`: Hiển thị danh sách bàn phân chia theo Khu vực (Tầng 1, Tầng 2, Sân vườn,...).
  - [ ] Thẻ Bàn với màu sắc trạng thái chuẩn:
    - [ ] `Trống` (Available - Màu xám/xanh lá nhẹ): Sẵn sàng xếp khách.
    - [ ] `Đang sử dụng` (Occupied - Màu cam/vàng): Đang có order chưa thanh toán, hiển thị tổng tiền tạm tính & số món.
    - [ ] `Đã thanh toán` (Paid - Màu xanh dương/lục): Đã thanh toán, sẵn sàng dọn bàn.
  - [ ] Realtime status updates qua Supabase Realtime Subscription cho danh sách bàn.

- [ ] **Task 4.2: Tích Hợp Bàn Vào Luồng Order POS**
  - [ ] `components/pos/TableSelectorModal.tsx`: Modal chọn bàn khi bắt đầu tạo đơn hàng POS.
  - [ ] Tùy chọn chuyển đổi nhanh giữa `Dine-in` (Ăn tại quầy/bàn) và `Takeaway` (Mang đi).
  - [ ] Tự động gắn thông tin bàn vào POS Cart State.

- [ ] **Task 4.3: Tính Năng Chuyển Bàn (Transfer Table)**
  - [ ] `components/tables/TransferTableModal.tsx`: Chọn bàn gốc -> Chọn bàn đích trống.
  - [ ] Xử lý Server Action / API Handler cập nhật `table_id` trong `orders` và cập nhật lại trạng thái bàn cũ/bàn mới trong DB.

---

## Phase 5: Quy Trình Thanh Toán (Checkout & Payment)
- [ ] **Task 5.1: Modal Thanh Toán (Checkout Modal)**
  - [ ] `components/pos/CheckoutModal.tsx`: Dialog hiển thị chi tiết hóa đơn trước khi thanh toán.
  - [ ] Danh sách tóm tắt các món, tổng tiền cần thanh toán.

- [ ] **Task 5.2: Chọn Phương Thức Thanh Toán**
  - [ ] Tab chọn phương thức: **Tiền mặt** (Cash) vs **Chuyển khoản / Mã QR** (Bank Transfer).
  - [ ] Tích hợp hiển thị Mã QR chuyển khoản ngân hàng tĩnh/động (VietQR) theo Tổng tiền đơn hàng.

- [ ] **Task 5.3: Bộ Tính Tiền Thừa Tự Động (Cash Calculator)**
  - [ ] Các nút bấm nhanh gợi ý số tiền khách đưa: `Đúng số tiền`, `50,000đ`, `100,000đ`, `200,000đ`, `500,000đ`.
  - [ ] Ô nhập số tiền khách đưa tùy chỉnh.
  - [ ] Tự động tính và hiển thị nổi bật **Tiền thừa trả lại khách**.
  - [ ] Cảnh báo nếu số tiền khách đưa chưa đủ.

- [ ] **Task 5.4: Xử Lý Xác Nhận Thanh Toán (Payment Transaction API/Action)**
  - [ ] Viết Server Action `completePaymentAction`:
    - [ ] Lưu hóa đơn vào bảng `orders` (trạng thái -> `completed`).
    - [ ] Lưu các mặt hàng vào `order_items` & `order_item_toppings`.
    - [ ] Lưu lịch sử giao dịch vào bảng `payments`.
    - [ ] Cập nhật trạng thái Bàn tương ứng -> `available`.
  - [ ] Xóa giỏ hàng local (`clearCart()`) & Hiển thị thông báo Toast thành công.

- [ ] **Task 5.5: Mẫu In Hóa Đơn (Invoice Print Component)**
  - [ ] `components/pos/InvoicePrintReceipt.tsx`: Layout hóa đơn thanh toán chuẩn khổ giấy thermal 80mm (K80).
  - [ ] Tự động mở cửa sổ in ấn của trình duyệt (`window.print()`) khi nhấn nút "In hóa đơn".

---

## Phase 6: Quản Lý Menu & Thực Đơn (Admin Menu Management)
- [ ] **Task 6.1: Màn Hình Quản Lý Sản Phẩm & Danh Mục (`app/(dashboard)/menu/page.tsx`)**
  - [ ] Bảng danh sách món ăn với các thông tin: Hình ảnh, Tên món, Danh mục, Giá gốc, Trạng thái (Đang bán / Ngừng bán), Nút Thao tác (Sửa/Xóa).
  - [ ] Ô tìm kiếm & Bộ lọc món theo Danh mục.

- [ ] **Task 6.2: Form Thêm / Sửa Món Ăn (Product Form Modal)**
  - [ ] `components/menu/ProductFormModal.tsx` sử dụng React Hook Form & Zod schema.
  - [ ] Các trường nhập: Tên món, Danh mục (Dropdown), Giá bán base, Mô tả, Trạng thái active switch.
  - [ ] Upload hình ảnh món ăn lên Supabase Storage bucket (`product-images`).

- [ ] **Task 6.3: Quản Lý Size & Toppings Theo Món**
  - [ ] Section quản lý danh sách Size cho món (Tên size, Giá chênh lệch, Đặt làm mặc định).
  - [ ] Section gán Toppings cho món (Tick chọn từ danh sách Topping chung).

- [ ] **Task 6.4: Form Quản Lý Danh Mục & Toppings Chung**
  - [ ] `components/menu/CategoryManagerModal.tsx`: Thêm/sửa/xóa danh mục, thay đổi thứ tự hiển thị.
  - [ ] `components/menu/ToppingManagerModal.tsx`: Thêm/sửa/xóa danh sách topping chung & giá tiền topping.

---

## Phase 7: Lịch Sử Đơn Hàng & Báo Cáo Dashboard (Analytics & History)
- [ ] **Task 7.1: Màn Hình Lịch Sử Đơn Hàng (`app/(dashboard)/orders/page.tsx`)**
  - [ ] Bảng danh sách tất cả các đơn hàng: Mã đơn (Order Code), Thời gian, Nhân viên, Bàn/Mang đi, Tổng tiền, Phương thức thanh toán, Trạng thái (`pending`, `completed`, `cancelled`).
  - [ ] Bộ lọc đơn hàng theo: Khoảng thời gian (Hôm nay, Tuần này, Tháng này), Trạng thái, Phương thức thanh toán.
  - [ ] Ô tìm kiếm theo Mã đơn hàng hoặc Tên nhân viên.

- [ ] **Task 7.2: Modal Chi Tiết Đơn Hàng (Order Detail Drawer)**
  - [ ] `components/orders/OrderDetailModal.tsx`: Hiển thị danh sách từng món, size, topping, ghi chú, thông tin thanh toán, tiền thừa.
  - [ ] Nút Hủy đơn (Hủy đơn hàng đối với tài khoản Admin) kèm lý do hủy.
  - [ ] Nút In lại hóa đơn.

- [ ] **Task 7.3: Màn Hình Dashboard Admin (`app/(dashboard)/page.tsx`)**
  - [ ] **Các thẻ chỉ số chính (KPI Cards):**
    - [ ] Doanh thu hôm nay (kèm % so với hôm qua).
    - [ ] Tổng số đơn hàng hôm nay.
    - [ ] Giá trị trung bình/đơn hàng (Doanh thu / Số đơn).
    - [ ] Số bàn đang có khách sử dụng.
  - [ ] **Bảng Món Bán Chạy (Top Sellers Table):** Top 5 món có số lượng gọi nhiều nhất trong ngày.
  - [ ] **Biểu đồ Doanh thu (Revenue Chart):** Biểu đồ cột/đường doanh thu theo khung giờ trong ngày hoặc theo ngày trong tuần.

---

## Phase 8: Kiểm Thử, Tối Ưu UX, State & Nghiệm Thu
- [ ] **Task 8.1: Kiểm Tra Trạng Thái UX Feedback (Loading, Empty, Error)**
  - [ ] Đảm bảo Skeleton loader xuất hiện mượt mà khi fetch dữ liệu từ Supabase.
  - [ ] Empty state trực quan khi chưa chọn món, chưa chọn bàn hoặc không tìm thấy món.
  - [ ] Toast notification hiển thị bằng Tiếng Việt thông báo thành công hoặc lỗi chi tiết.

- [ ] **Task 8.2: Kiểm Thử Responsive & Thao Tác Cảm Ứng (Touchscreen UI)**
  - [ ] Thử nghiệm giao diện trên kích thước màn hình Tablet (1024x768) và Desktop (1920x1080).
  - [ ] Đảm bảo tất cả các button, tab, card món ăn có chiều cao tối thiểu 44px, dễ bấm bằng ngón tay.
  - [ ] Kiểm tra không bị cuộn trang thừa ngoài khu vực danh sách món.

- [ ] **Task 8.3: Kiểm Tra Dữ Liệu Thực & Xóa Dữ Liệu Thử Nghiệm**
  - [ ] Kiểm tra toàn bộ luồng tạo đơn -> thanh toán -> cập nhật bàn -> báo cáo doanh thu chạy 100% dữ liệu thực trên Supabase Database.
  - [ ] Đảm bảo không còn hardcode mock data ở bất kỳ component nào.
  - [ ] Kiểm thử build production `npm run build` đảm bảo không có lỗi TypeScript hay Linting.
