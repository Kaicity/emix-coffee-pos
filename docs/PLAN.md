# E-MIX COFFEE POS - PHASED IMPLEMENTATION PLAN & DETAILED CHECKLIST

---

# GIAI ĐOẠN 1: HỆ THỐNG POS BÁN HÀNG & ĐIỀU PHỐI PHA CHẾ (MVP - ĐÃ HOÀN THÀNH)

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
  - [x] Tạo script migration SQL hỗ trợ mô hình Fast-Casual Cafe (Order quầy + Thẻ rung / Số thứ tự + KDS):
    - [x] Enum types: `user_role`, `order_status` (`pending`, `preparing`, `ready`, `completed`, `cancelled`), `order_type`, `payment_method`.
    - [x] Bảng `profiles` (id, full_name, role, phone, avatar_url).
    - [x] Bảng `categories` (id, name, slug, display_order, is_active).
    - [x] Bảng `products` (id, category_id, name, description, base_price, image_url, is_active).
    - [x] Bảng `product_sizes` (id, product_id, name, price_adjustment, is_default).
    - [x] Bảng `toppings` (id, name, price, is_active).
    - [x] Bảng `product_toppings` (product_id, topping_id).
    - [x] Bảng `orders` (id, order_code, queue_number, pager_number, staff_id, order_type, status, subtotal, discount, total_amount, note).
    - [x] Bảng `order_items` (id, order_id, product_id, product_name, size_name, size_price, unit_price, quantity, total_price, note).
    - [x] Bảng `order_item_toppings` (id, order_item_id, topping_id, topping_name, topping_price).
    - [x] Bảng `payments` (id, order_id, payment_method, amount_paid, change_given, transaction_ref, paid_at).

- [x] **Task 1.4: Cấu hình RLS Policies & Seed Dữ liệu Ban Đầu**
  - [x] Viết RLS policies cho phép Nhân viên/Admin đọc dữ liệu danh mục & món ăn.
  - [x] Viết RLS policies quản lý đơn hàng & thanh toán cho Staff/Admin.
  - [x] Tạo script seed SQL `supabase/seed.sql`:
    - [x] Seed 6 Danh mục mẫu: _Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh_.
    - [x] Seed Món ăn mẫu cho từng danh mục kèm Size (S, M, L) và Topping (Trân châu đen, Kem cheese, Thạch củ năng,...).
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
    - [x] Quản lý (Admin): Được truy cập tất cả routes (`/pos`, `/kitchen`, `/orders`, `/menu`, `/dashboard`, `/staff`).
    - [x] Nhân viên (Staff / Barista): Truy cập `/pos`, `/kitchen`, `/orders`. Tự động chuyển hướng về `/pos` nếu cố vào trang Admin.

- [x] **Task 2.3: Layout Chung, Thanh Header Nhân Viên & Sidebar Navigation (App Shell)**
  - [x] Xây dựng `components/layout/AppSidebar.tsx` chuẩn shadcn/ui Sidebar (cố định bên trái desktop, collapsible icon, drawer mobile/tablet).
  - [x] Chuyển đổi navigation items từ Header sang AppSidebar có phân nhóm logic ("Vận Hành Quầy" & "Quản Trị Hệ Thống"), trạng thái active nổi bật tông màu Coffee Amber.
  - [x] Tích hợp `SidebarProvider`, `AppSidebar`, `SidebarInset` vào `app/(dashboard)/layout.tsx`.
  - [x] Tối ưu `components/layout/Header.tsx`: Giữ lại thông tin nhân viên, vai trò (Admin / Staff), đồng hồ ca làm việc, nút SidebarTrigger và nút Đăng xuất (`components/layout/LogoutModal.tsx`).

---

## Phase 3: Giao Diện POS Order Bán Hàng Trực Quan (Core POS UI)

- [x] **Task 3.1: Layout Màn Hình POS 2 Cột**
  - [x] Xây dựng `app/(dashboard)/pos/page.tsx` bố cục cố định màn hình (no page scrollbar).
  - [x] **Cột trái (65-70% width):** Khu vực Danh mục & Lưới Sản phẩm.
  - [x] **Cột phải (30-35% width):** Khu vực Giỏ hàng (Cart Sheet) & Tổng tiền.

- [x] **Task 3.2: Zustand POS Cart Store (`store/usePosCartStore.ts`)**
  - [x] Định nghĩa type `CartItem`: product, size, selectedToppings, quantity, note, itemTotalPrice.
  - [x] Implement state & actions:
    - [x] `orderType` ('dine_in' | 'takeaway'), `pagerNumber` (mã thẻ rung).
    - [x] `addItem(item)`: Tự động gom nhóm nếu cùng Món + cùng Size + cùng Topping + cùng Ghi chú, hoặc thêm dòng mới.
    - [x] `updateQuantity(cartItemId, delta)`: Tăng/giảm số lượng món. Tự động xóa nếu qty = 0.
    - [x] `removeItem(cartItemId)`: Xóa món khỏi order.
    - [x] `clearCart()`: Xóa sạch giỏ hàng sau khi hoàn thành đơn hoặc hủy đơn.
    - [x] Selectors tính toán: `subtotal`, `totalAmount`, `totalItemsCount`.

- [x] **Task 3.3: Component Danh Mục & Lưới Món Ăn**
  - [x] `components/pos/CategoryTabs.tsx`: Thanh cuộn ngang chọn danh mục (Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh). Nút active nổi bật.
  - [x] `components/pos/ProductSearch.tsx`: Ô tìm kiếm nhanh món ăn theo tên.
  - [x] `components/pos/ProductCard.tsx`: Card hiển thị hình ảnh sản phẩm, tên món, giá gốc, badge size sẵn có. Click vào mở Modal hoặc thêm thẳng món mặc định.
  - [x] `components/pos/ProductGrid.tsx`: Hiển thị lưới món ăn responsive (3-4 cột trên Tablet/Desktop), phân nhóm theo từng loại món với đường kẻ kết hợp nhãn (Divider + Label) khi chọn "Tất Cả Món", Skeleton loading state và Empty state khi không có món.

- [x] **Task 3.4: Modal Tùy Chọn Món (Product Customization Modal)**
  - [x] `components/pos/ProductCustomizationModal.tsx`:
    - [x] Chọn Size: Chuẩn hóa hiển thị các nút kích cỡ rõ ràng: `S (Nhỏ)`, `M (Vừa)`, `L (Lớn)` kèm giá chênh lệch.
    - [x] Chọn Topping: Đánh dấu chọn nhiều Topping (Trân châu, Cream, Thạch,...) kèm giá lẻ.
    - [x] Nhập Ghi chú món: Nút ghi chú nhanh ("Ít đá", "Không đá", "50% ngọt", "Không ngọt") + Input cho ghi chú tùy chỉnh.
    - [x] Chọn số lượng ban đầu (+ / -).
    - [x] Hiển thị tổng giá tạm tính của món đang chọn.
    - [x] Nút bấm lớn "Thêm vào đơn hàng".

- [x] **Task 3.5: Component Giỏ Hàng POS (Cart Sheet)**
  - [x] `components/pos/CartItemRow.tsx`: Dòng món trong giỏ hiển thị: Tên món, Size, Topping đã chọn, Ghi chú, Giá lẻ, Bộ nút tăng/giảm số lượng nhanh và nút Xóa.
  - [x] `components/pos/CartHeader.tsx`: Nút bấm chuyển nhanh loại đơn `☕ Uống Tại Quán` / `🛍️ Mang Đi` + Nhập mã Thẻ Rung (Pager #).
  - [x] `components/pos/CartFooter.tsx`: Hiển thị Tổng số lượng món, Tạm tính, Tổng tiền realtime và Nút bấm lớn "Thanh toán" (disabled nếu giỏ hàng trống).

---

## Phase 4: Màn Hình Pha Chế & Điều Phối Nhận Nước (Barista KDS & Order Queue Management)

- [x] **Task 4.1: Tích Hợp Số Thẻ Rung & Quản Lý Thẻ Tự Động Realtime (Realtime Pager Release)**
  - [x] Thêm ô nhập/chọn nhanh số thẻ rung (`pager_number`) trên `CartHeader.tsx` (quick-select #01–#20).
  - [x] Quản lý trạng thái thẻ rung Realtime: Chỉ hiển thị các số thẻ sẵn sàng trong menu chọn thẻ; các thẻ đang phục vụ đơn hàng (`pending`, `preparing`, `ready`) sẽ tự động ẩn đi. Khi đơn hàng hoàn tất (`completed`), số thẻ sẽ lập tức hiển thị lại trong menu.
  - [x] Cảnh báo thông minh khi thu ngân nhập trùng số thẻ đang phục vụ tại đơn khác.
  - [x] Thêm logic tự động sinh số thứ tự gọi nước (`queue_number`) trong ngày (ví dụ: #01, #02, #03...).
  - [x] Validate thông tin thẻ rung khi khách chọn `Uống tại quán` (visual warning, border đỏ).

- [x] **Task 4.2: Giao Diện Màn Hình Pha Chế Barista KDS (`app/(dashboard)/kitchen/page.tsx`)**
  - [x] Bố cục dạng cột / thẻ Kanban chia theo 3 trạng thái:
    - [x] `Chờ Pha Chế` (Pending Queue - Màu cam) — `KitchenColumn`.
    - [x] `Đang Pha Chế` (Preparing / In Progress - Màu xanh dương) — `KitchenColumn`.
    - [x] `Sẵn Sàng / Đang Gọi Khách` (Ready for Pickup - Màu xanh lá) — `KitchenColumn`.
  - [x] Tối ưu UX màn hình pha chế: Cả 3 cột đều có vùng cuộn độc lập (`overflow-y-auto`, `min-h-0`), Header mỗi cột luôn cố định ở trên (`sticky top-0`) khi cuộn danh sách đơn hàng.
  - [x] Tích hợp Supabase Realtime Subscription để tự động nhận đơn mới tức thì khi thu ngân thanh toán — `KitchenDisplay`.
  - [x] Thẻ đơn hiển thị: Số gọi / Thẻ rung (Font to rõ ràng), Loại đơn (`[Tại quán]` / `[Mang đi]`), Thời gian chờ (Realtime timer đếm phút, đỏ nếu > 10p), Chi tiết món, size, topping, ghi chú — `KitchenOrderCard`.

- [x] **Task 4.3: Tương Tác Chuyển Trạng Thái Pha Chế & Gọi Nhận Nước 1 Chạm**
  - [x] Server Action cập nhật trạng thái đơn hàng (`orders.status`) — `app/actions/kitchen.ts`:
    - [x] Nút `Bắt đầu pha chế` (chuyển sang `preparing`).
    - [x] Nút `Hoàn thành & Gọi khách` (chuyển sang `ready`).
    - [x] Nút `Khách đã nhận nước` (chuyển sang `completed`).
  - [x] Bộ lọc đơn theo loại: Tất cả, Tại quán, Mang đi — `KitchenFilterBar`.

- [x] **Task 4.4: Hiệu Ứng Âm Thanh & Thông Báo Gọi Món**
  - [x] Phát âm thanh Ding/Chime nhẹ nhàng khi có đơn mới chuyển đến Bar — `lib/hooks/useKitchenSound.ts`.
  - [x] Hiệu ứng chuông rung trực quan khi đơn chuyển sang trạng thái `Sẵn sàng nhận nước` (CSS animation pulse-border + bell-shake).

---

## Phase 5: Quy Trình Thanh Toán (Checkout & Payment)

- [x] **Task 5.1: Modal Thanh Toán (Checkout Modal)**
  - [x] `components/pos/CheckoutModal.tsx`: Dialog hiển thị chi tiết hóa đơn trước khi thanh toán.
  - [x] Hiển thị rõ: Loại đơn (`Tại quán` / `Mang đi`), Số Thẻ Rung / Số Gọi Món, danh sách món, tổng tiền.

- [x] **Task 5.2: Chọn Phương Thức Thanh Toán**
  - [x] Tab chọn phương thức: **Tiền mặt** (Cash) vs **Chuyển khoản / Mã QR** (Bank Transfer).
  - [x] Tích hợp hiển thị Mã QR chuyển khoản ngân hàng tĩnh/động (VietQR) theo Tổng tiền đơn hàng.

- [x] **Task 5.3: Bộ Tính Tiền Thừa Tự Động (Cash Calculator)**
  - [x] Các nút bấm nhanh gợi ý số tiền khách đưa: `Đúng số tiền`, `50,000đ`, `100,000đ`, `200,000đ`, `500,000đ`.
  - [x] Ô nhập số tiền khách đưa tùy chỉnh.
  - [x] Tự động tính và hiển thị nổi bật **Tiền thừa trả lại khách**.
  - [x] Cảnh báo nếu số tiền khách đưa chưa đủ.

- [x] **Task 5.4: Xử Lý Xác Nhận Thanh Toán (Payment Transaction API/Action)**
  - [x] Viết Server Action `completePaymentAction`:
    - [x] Tạo số thứ tự đơn hàng `queue_number` kế tiếp trong ngày.
    - [x] Lưu hóa đơn vào bảng `orders` (trạng thái -> `pending` - sẵn sàng cho Bar pha chế).
    - [x] Lưu các mặt hàng vào `order_items` & `order_item_toppings`.
    - [x] Lưu lịch sử giao dịch vào bảng `payments`.
  - [x] Xóa giỏ hàng local (`clearCart()`) & Hiển thị thông báo Toast thành công kèm số gọi.

- [x] **Task 5.5: Mẫu In Hóa Đơn & Phiếu Order (Invoice & Order Slip Print)**
  - [x] `components/pos/InvoicePrintReceipt.tsx`: Layout hóa đơn thanh toán K80.
  - [x] Hiển thị nổi bật **SỐ GỌI / SỐ THẺ RUNG (#...)** ở đầu hóa đơn để Barista & Khách đối chiếu.
  - [x] Tự động mở cửa sổ in ấn của trình duyệt (`window.print()`).

---

## Phase 6: Quản Lý Menu & Thực Đơn (Admin Menu Management)

- [x] **Task 6.1: Màn Hình Quản Lý Sản Phẩm & Danh Mục (`app/(dashboard)/menu/page.tsx`)**
  - [x] Bảng danh sách món ăn: Hình ảnh, Tên món, Danh mục, Giá gốc, Trạng thái (Đang bán / Ngừng bán), Nút Thao tác (Sửa/Xóa).
  - [x] Ô tìm kiếm & Bộ lọc món theo Danh mục.

- [x] **Task 6.2: Form Thêm / Sửa Món Ăn (Product Form Modal)**
  - [x] `components/menu/ProductFormModal.tsx` sử dụng React Hook Form & Zod schema.
  - [x] Các trường nhập: Tên món, Danh mục, Giá bán base, Mô tả, Trạng thái active switch.
  - [x] Upload hình ảnh món ăn lên Supabase Storage bucket (`product-images`).

- [x] **Task 6.3: Quản Lý Size & Toppings Theo Món**
  - [x] Section quản lý danh sách Size cho món (Tên size, Giá chênh lệch, Đặt làm mặc định).
  - [x] Section gán Toppings cho món (Tick chọn từ danh sách Topping chung).

- [x] **Task 6.4: Form Quản Lý Danh Mục & Toppings Chung**
  - [x] `components/menu/CategoryManagerModal.tsx`: Thêm/sửa/xóa danh mục, thay đổi thứ tự hiển thị.
  - [x] `components/menu/ToppingManagerModal.tsx`: Thêm/sửa/xóa danh sách topping chung & giá tiền topping.

---

## Phase 7: Lịch Sử Đơn Hàng & Báo Cáo Dashboard (Analytics & History)

- [x] **Task 7.1: Màn Hình Lịch Sử Đơn Hàng (`app/(dashboard)/orders/page.tsx`)**
  - [x] Bảng danh sách tất cả các đơn hàng: Mã đơn (Order Code), Số gọi / Thẻ rung, Thời gian, Nhân viên, Loại đơn, Tổng tiền, Phương thức thanh toán, Trạng thái (`pending`, `preparing`, `ready`, `completed`, `cancelled`).
  - [x] Bộ lọc đơn hàng theo: Khoảng thời gian (Hôm nay, Tuần này, Tháng này), Trạng thái phục vụ, Phương thức thanh toán.
  - [x] Ô tìm kiếm theo Mã đơn hàng, Số thẻ rung hoặc Tên nhân viên.

- [x] **Task 7.2: Modal Chi Tiết Đơn Hàng (Order Detail Drawer)**
  - [x] `components/orders/OrderDetailModal.tsx`: Hiển thị danh sách từng món, size, topping, ghi chú, thông tin thanh toán, tiền thừa.
  - [x] Nút Hủy đơn (dành cho Admin) kèm lý do hủy.
  - [x] Nút In lại hóa đơn.

- [x] **Task 7.3: Màn Hình Dashboard Admin (`app/(dashboard)/dashboard/page.tsx`)**
  - [x] **Các thẻ chỉ số chính (KPI Cards):**
    - [x] Doanh thu hôm nay (kèm % so với hôm qua).
    - [x] Tổng số đơn hàng hôm nay.
    - [x] Giá trị trung bình/đơn hàng (Doanh thu / Số đơn).
    - [x] Số đơn đang chờ pha chế trong hàng đợi (In-Queue).
  - [x] **Bảng Món Bán Chạy (Top Sellers Table):** Top 5 món có số lượng gọi nhiều nhất trong ngày.
  - [x] **Biểu đồ Doanh thu (Revenue Chart):** Biểu đồ cột/đường doanh thu theo khung giờ trong ngày hoặc theo ngày trong tuần.

---

## Phase 8: Kiểm Thử, Tối Ưu UX, State & Nghiệm Thu

- [x] **Task 8.1: Kiểm Tra Trạng Thái UX Feedback (Loading, Empty, Error)**
  - [x] Skeleton loader xuất hiện mượt mà khi fetch dữ liệu.
  - [x] Empty state trực quan khi chưa chọn món hoặc hàng đợi pha chế đang trống.
  - [x] Toast & Audio notification thông báo đơn mới hoặc đổi trạng thái pha chế.
  - [x] Tối ưu hóa hiệu năng và UX chuyển route:
    - [x] Thêm `loading.tsx` skeleton chuyên biệt cho từng page (`pos`, `kitchen`, `orders`, `dashboard`, `inventory`, `staff`, `menu/*`).
    - [x] Tích hợp thanh tiến trình điều hướng `RouteProgressBar` và phản hồi pending state lập tức trên `AppSidebar`.
    - [x] Khử trùng lặp truy vấn Auth & User Profile per-request qua React `cache()`.
    - [x] Song song hóa toàn bộ queries khởi tạo trong `PosPage` (7 queries đồng thời) giúp tải trang tức thì.

- [x] **Task 8.2: Kiểm Thử Responsive & Thao Tác Cảm Ứng (Touchscreen UI)**
  - [x] Thử nghiệm giao diện trên kích thước màn hình Tablet (1024x768) và Desktop (1920x1080).
  - [x] Tất cả các button, tab, card món ăn và nút chuyển trạng thái pha chế có chiều cao tối thiểu 44px, dễ bấm bằng ngón tay.

- [x] **Task 8.3: Kiểm Tra Dữ Liệu Thực & Xóa Dữ Liệu Thử Nghiệm**
  - [x] Kiểm tra toàn bộ luồng tạo đơn -> thanh toán -> điều phối pha chế KDS -> gọi nhận nước -> báo cáo doanh thu chạy 100% dữ liệu thực trên Supabase.
  - [x] Kiểm thử build production `npm run build` đảm bảo không có lỗi TypeScript hay Linting.

---

# GIAI ĐOẠN 2: MỞ RỘNG QUẢN TRỊ KHO, CÔNG THỨC MÓN, GIÁ VỐN & NHÂN SỰ (KẾ HOẠCH TRIỂN KHAI)

## Phase 9: Quản Lý Nguyên Liệu & Tồn Kho (Inventory & Raw Materials)

- [x] **Task 9.1: Migration Database Schema Bảng Nguyên Liệu & Biến Động Kho**
  - [x] Viết script SQL migration tạo bảng `ingredients` (id, name, sku, unit, cost_price, current_stock, min_stock, is_active).
  - [x] Viết script SQL migration tạo bảng `inventory_transactions` (id, ingredient_id, transaction_type, quantity, unit_cost, total_cost, reference_id, note, created_by).
  - [x] Thiết lập RLS policies phân quyền cho Admin & Staff.
  - [x] Cập nhật TypeScript Database Types (`types/database.types.ts`).

- [x] **Task 9.2: Màn Hình Quản Trị Kho (`app/(dashboard)/inventory/page.tsx`)**
  - [x] Bảng danh sách nguyên liệu: Mã SKU, Tên nguyên liệu, Đơn vị tính (g, ml, cái, hộp,...), Đơn giá vốn, Tồn kho hiện tại, Ngưỡng cảnh báo, Trạng thái tồn (Còn hàng, Sắp hết, Hết hàng).
  - [x] Bộ lọc theo trạng thái tồn kho & Ô tìm kiếm nhanh nguyên liệu theo tên/SKU.
  - [x] Thẻ KPI tóm tắt kho: Tổng số nguyên liệu, Số mặt hàng sắp hết/dưới định mức, Tổng giá trị tồn kho (VND).

- [x] **Task 9.3: Form Thêm / Sửa Nguyên Liệu (`components/inventory/IngredientModal.tsx`)**
  - [x] Form validate bằng React Hook Form + Zod (`lib/validations/inventory.ts`).
  - [x] Các trường: Tên nguyên liệu, SKU tự sinh hoặc tự nhập, Đơn vị tính cơ bản, Giá vốn nhập trung bình, Ngưỡng tồn kho tối thiểu.
  - [x] Server Action thêm/sửa nguyên liệu (`app/actions/inventory.ts`).

- [x] **Task 9.4: Chức Năng Nhập Kho & Điều Chỉnh Tồn Kho (Stock Transactions Modal)**
  - [x] `components/inventory/StockImportModal.tsx`: Phiếu nhập hàng mới từ nhà cung cấp (chọn nguyên liệu, số lượng nhập, đơn giá nhập, tổng tiền).
  - [x] `components/inventory/StockAdjustmentModal.tsx`: Phiếu kiểm kê / điều chỉnh số lượng tồn thực tế (ghi nhận lý do: hao hụt, hư hỏng, kiểm kê định kỳ).
  - [x] Tự động ghi nhận log giao dịch vào `inventory_transactions`.

---

## Phase 10: Quản Lý Công Thức Món & Định Lượng (BOM / Recipe Management)

- [x] **Task 10.1: Migration Database Schema Công Thức Món & Topping**
  - [x] Viết script SQL migration tạo bảng `product_recipes` (product_id, size_id, ingredient_id, quantity_required).
  - [x] Viết script SQL migration tạo bảng `topping_recipes` (topping_id, ingredient_id, quantity_required).
  - [x] RLS policies bảo vệ dữ liệu công thức (Chỉ Admin được sửa).

- [x] **Task 10.2: Giao Diện Thiết Lập Công Thức Món Theo Size (`components/menu/ProductRecipeModal.tsx`)**
  - [x] Tích hợp nút "Công thức (BOM)" trong màn hình Quản lý Menu (`/menu`).
  - [x] Cho phép cấu hình định lượng nguyên liệu cho từng Size của món (Size S, M, L).
  - [x] Chọn nguyên liệu từ danh mục kho, nhập số lượng tiêu hao (Ví dụ: 1 ly Trà sữa Oolong Size M = 150ml nước cốt trà + 30g bột sữa + 20ml đường + 1 ly giấy + 1 nắp + 1 ống hút).
  - [x] **Tối ưu UX nhập liệu**: Hỗ trợ tính năng sao chép công thức nhanh giữa các size (từ Size S sang Size M, L hoặc sao chép sang tất cả các size) và nút lưu toàn bộ size 1 lần giúp giảm thiểu tối đa thao tác nhập liệu lại từ đầu.

- [x] **Task 10.3: Giao Diện Thiết Lập Định Lượng Topping (`components/menu/ToppingRecipeModal.tsx`)**
  - [x] Cấu hình nguyên liệu tiêu hao cho từng loại Topping (Ví dụ: 1 phần Topping Trân châu đen = 35g trân châu thô).

- [x] **Task 10.4: Tự Động Tính Giá Vốn Định Mức Tiêu Chuẩn (Standard Food Cost)**
  - [x] Tự động tính toán tổng chi phí nguyên liệu cho từng Size và Topping dựa trên đơn giá vốn nguyên liệu hiện tại.
  - [x] Hiển thị trực quan: Giá bán niêm yết vs Giá vốn định mức vs Tỷ suất lợi nhuận kỳ vọng (%) ngay trên modal công thức.

---

## Phase 11: Quản Lý Kho Bằng Phiếu Nhập / Xuất / Kiểm Kê (Chuyển Đổi Nghiệp Vụ Quản Lý Kho v2)

- [x] **Task 11.1: Quản Lý Kho Bằng Phiếu Nhập, Xuất Và Kiểm Kê Cân Chỉnh (Manual Inventory Management)**
  - [x] Phiếu nhập kho (`importStockAction`): Nhập hàng từ nhà cung cấp, cập nhật `current_stock` và tùy chọn cập nhật `cost_price`.
  - [x] Phiếu xuất kho (`exportStockAction`): Xuất kho cho sản xuất, hỏng hóc, bàn giao nội bộ; ghi log `export`, giảm `current_stock`.
  - [x] Phiếu kiểm kê / cân chỉnh (`adjustStockAction`): Cân chỉnh số tồn thực tế hoặc ghi nhận hao hụt, ghi log `adjustment` / `waste`.
  - [x] Đảm bảo tính toàn vẹn: Tồn kho chỉ cập nhật khi giao dịch thành công; tự động rollback nếu ghi transaction thất bại; không sửa/xóa trực tiếp bản ghi giao dịch đã tạo (append-only audit log).

- [x] **Task 11.2: Ngừng Tự Động Trừ Kho Khi Thanh Toán POS & Hoàn Kho Khi Hủy Đơn**
  - [x] `completePaymentAction`: Bỏ gọi `deductInventoryForOrder`. Giữ nguyên snapshot COGS từ BOM (`calculateOrderCogsSnapshot`) để tính lợi nhuận định mức.
  - [x] `cancelOrderAction`: Bỏ gọi `reverseInventoryForOrder`. Tồn kho không bị can thiệp tự động khi hủy đơn.
  - [x] Giữ lại các hàm `deductInventoryForOrder` và `reverseInventoryForOrder` trong `inventory.ts` cho mục đích tham chiếu/tái sử dụng tương lai.

- [x] **Task 11.3: Cảnh Báo Tồn Kho Dựa Trên Tồn Thực Tế Tại Quán**
  - [x] Kiểm tra tồn kho nguyên liệu server-side tại `app/(dashboard)/pos/page.tsx` khi load trang.
  - [x] Hiển thị badge cảnh báo nguyên liệu sắp hết / hết hàng dựa trên tồn kho thực tế được nhập và kiểm kê tại quán.

- [x] **Task 11.4: Giao Diện Phiếu Xuất Kho & Tích Hợp Toàn Diện (UI/UX Stock Export)**
  - [x] Xây dựng modal tạo phiếu xuất kho `components/inventory/StockExportModal.tsx` với Zod validation (`stockExportSchema`).
  - [x] Tích hợp nút "Xuất Kho" trên thanh công cụ và nút "Xuất kho nhanh" trong menu từng dòng của `InventoryContainer.tsx`.
  - [x] Cập nhật `InventoryTransactionsTable.tsx`: hỗ trợ lọc theo loại "Xuất kho", gắn nhãn badge trực quan cho `export`, và đánh dấu `(Cũ)` cho các giao dịch lịch sử `sale_deduction` & `order_refund`.

- [x] **Task 11.5: Tự Động Tính Giá Vốn & Quy Đổi Đơn Vị Mua Hàng Vào Tồn Kho Chuẩn**
  - [x] Cải tiến modal thêm mới nguyên liệu `IngredientModal.tsx`:
    - [x] Tích hợp bộ quy đổi: Số lượng mua (`purchaseQty`), Đơn vị mua (`purchaseUnit` + quick pills: thùng, hộp, can, bao...), Đơn giá mua (`purchasePrice`), Quy cách đóng gói (`packageSize`).
    - [x] Tự động tính toán: Tổng tiền mua, Số lượng tồn quy đổi (`purchaseQty * packageSize`), Giá vốn đơn vị chuẩn (`purchasePrice / packageSize` làm tròn đ).
    - [x] Tự động đồng bộ số liệu vào `cost_price`, `current_stock` và ghi chú khởi tạo kho `initial_import_note`.
  - [x] Đồng bộ tiện ích quy đổi trên modal tạo phiếu nhập hàng `StockImportModal.tsx`, tự động điền `quantity` và `unit_cost`.
  - [x] Đảm bảo tuân thủ design system hiện có (Amber theme, Radix UI, Card layout, responsive).

---

## Phase 12: Quản Lý Giá Vốn & Báo Cáo Lợi Nhuận (COGS & Profit Margin Analytics)

- [x] **Task 12.1: Tính Toán & Lưu Trữ Giá Vốn Thực Tế Theo Đơn Hàng**
  - [x] Migration bổ sung cột `total_cogs` và `gross_profit` vào bảng `orders`.
  - [x] Bổ sung `unit_cogs` và `total_cogs` vào bảng `order_items` & `order_item_toppings`.
  - [x] Tự động snapshot giá vốn tại thời điểm bán hàng (đảm bảo lịch sử báo cáo tài chính không bị sai lệch khi giá nhập nguyên liệu tương lai thay đổi).

- [x] **Task 12.2: Bổ Sung Tab Báo Cáo Giá Vốn & Lợi Nhuận Vào Dashboard (`app/(dashboard)/dashboard/page.tsx`)**
  - [x] Bổ sung các thẻ KPI tài chính nâng cao:
    - [x] Tổng Doanh thu (Gross Revenue).
    - [x] Tổng Giá vốn hàng bán (Total COGS).
    - [x] Lợi nhuận gộp (Gross Profit = Doanh thu - COGS).
    - [x] Biên lợi nhuận gộp trung bình (Gross Profit Margin %).
  - [x] Biểu đồ tài chính: So sánh Doanh thu - Giá vốn - Lợi nhuận theo ngày/tuần/tháng.

- [x] **Task 12.3: Bảng Phân Tích Lợi Nhuận Theo Từng Món Ăn & Danh Mục**
  - [x] Bảng xếp hạng món ăn theo Lợi nhuận đóng góp (Món mang lại lợi nhuận cao nhất vs Món có biên lợi nhuận mỏng).
  - [x] Hỗ trợ xuất dữ liệu báo cáo ra file Excel `.xlsx` chuyên nghiệp đa Sheet (Xếp hạng món, Tổng hợp danh mục, Thông tin báo cáo) kèm định dạng độ rộng cột và tính tổng dòng cuối, cùng tùy chọn xuất CSV.

---

## Phase 13: Quản Lý Nhân Viên & Phân Quyền Tài Khoản ADMIN (Staff & RBAC)

- [x] **Task 13.1: Migration Schema Hồ Sơ Nhân Viên & Phân Quyền Chi Tiết**
  - [x] Cập nhật bảng `profiles`: bổ sung `pin_code` (Mã PIN 4-6 số), `is_active` (Duy trì 2 role chính: `admin` & `staff`), `email`, `role_id`.
  - [x] Thiết lập RLS policies: Chỉ Admin mới có quyền xem, tạo và chỉnh sửa tài khoản nhân viên.
  - [x] Tối ưu hóa kiểm soát trạng thái hoạt động (`is_active`): Chặn triệt để tài khoản bị khóa ở Middleware, Dashboard Layout, Trang đăng nhập (`/login`) và các Server Actions.

- [x] **Task 13.2: Màn Hình Quản Trị Nhân Viên (`app/(dashboard)/staff/page.tsx`)**
  - [x] Bảng danh sách nhân viên: Họ tên, Email, Số điện thoại, Vai trò (Admin / Staff), Trạng thái (Đang làm việc / Đã khóa), Ngày tham gia, Nút Thao tác (Sửa, Khóa/Mở khóa, Đặt lại mã PIN/Mật khẩu).
  - [x] Ô tìm kiếm nhân viên theo tên, email, số điện thoại, lọc vai trò và trạng thái.

- [x] **Task 13.3: Form Tạo Mới & Sửa Hồ Sơ Nhân Viên (`components/staff/StaffFormModal.tsx`)**
  - [x] Form validate React Hook Form + Zod (`lib/validations/staff.ts`).
  - [x] Tạo mới nhân viên tích hợp Supabase Auth (hỗ trợ cả Auth Admin API lẫn Fallback client-safe SignUp tạo user xác thực trong `auth.users`, đảm bảo toàn vẹn ràng buộc khóa ngoại `profiles_id_fkey`).
  - [x] Cho phép Admin phân quyền: `Admin` (Toàn quyền quản trị hệ thống, menu, kho, nhân sự, báo cáo) vs `Staff` (Nhân viên thao tác linh hoạt bán hàng POS, pha chế KDS, quản lý đơn hàng).
  - [x] Thiết lập Mã PIN đăng nhập nhanh / chấm công cho nhân viên.
- [x] **Task 13.4: Màn Hình Phân Quyền Role**
  - [x] Danh sách Role: Admin, Staff, ...
  - [x] Tạo/Sửa Role
  - [x] Permission matrix theo Module
  - [x] Checkbox: Xem / Thêm / Sửa / Xóa (Bỏ quyền Duyệt)
  - [x] Checkbox "Toàn quyền" cho từng module
  - [x] Checkbox "Chọn tất cả"
  - [x] Không cho xóa System Role
  - [x] Hiển thị số lượng permission đang được cấp

- [x] **Task 13.5: Phân Quyền Module Trực Tiếp Cho Từng User**
  - [x] Migration bảng `user_permissions` (user_id, module, action) với RLS chỉ Admin quản lý.
  - [x] Bỏ action `approve` khỏi hệ thống, chỉ giữ 4 actions: `view` / `create` / `edit` / `delete` (36 quyền tổng = 9 module × 4 action).
  - [x] Server Actions: `getUserPermissionsAction` & `updateUserPermissionsAction` trong `app/actions/staff.ts`.
  - [x] Component `components/staff/UserPermissionPanel.tsx`:
    - [x] Panel 2 cột: Danh sách nhân viên (Staff) bên trái + Ma trận quyền bên phải.
    - [x] Tìm kiếm nhân viên theo tên/email/SĐT.
    - [x] Ma trận Checkbox: Xem / Thêm / Sửa / Xóa theo từng Module.
    - [x] Checkbox "Toàn quyền" từng module & Checkbox "Chọn tất cả".
    - [x] Hiển thị nhãn "role" nhỏ để tham khảo quyền từ Role được gán.
    - [x] Nút Lưu Quyền với trạng thái animate khi có thay đổi chưa lưu.
    - [x] Không cho phân quyền user với tài khoản Admin (Admin luôn toàn quyền).
  - [x] Tab mới "Phân Quyền Người Dùng" trong `StaffContainer.tsx` (Tab thứ 3).

- [x] **Task 13.6: Tích Hợp Quyền Thực Thi & Điều Hướng Động Vào Sidebar & Route Guards**
  - [x] Tạo helper client-safe `lib/auth-permissions.ts` và hàm `hasModuleAccess()`.
  - [x] Mở rộng `getCachedUserProfile()` trong `lib/supabase/cached-auth.ts` để nạp danh sách permissions hiệu dụng (kết hợp `role_permissions` của vai trò và `user_permissions` riêng của người dùng).
  - [x] Tối ưu `components/layout/AppSidebar.tsx`: Lọc hiển thị động toàn bộ menu Vận Hành Quầy & Quản Trị Hệ Thống theo quyền hạn module của tài khoản thay vì chỉ dựa vào role `admin` cứng.
  - [x] Cập nhật `middleware.ts` và các route guards (`/menu`, `/inventory`, `/dashboard`, `/staff`, `/kitchen`, `/orders`, `/pos`) cho phép nhân viên đã được phân quyền truy cập và thao tác đúng module.
  - [x] Tự động nạp quyền vai trò mặc định vào ma trận checkbox `UserPermissionPanel.tsx` khi nhân viên chưa có phân quyền riêng, hiển thị trực quan và tránh mất quyền cũ khi thêm quyền mới.
  - [x] Tự động revalidate layout khi admin lưu quyền vai trò hoặc quyền người dùng (`revalidatePath('/', 'layout')`).

- [x] **Bugfix 13.6.1: Sửa lỗi phân quyền không hoạt động đúng (10/2026)**
  - [x] **Middleware**: Sửa `middleware.ts` từ chỗ chỉ block toàn bộ staff khỏi admin routes → kiểm tra `role_permissions` + `user_permissions` trong DB, cho phép nhân viên có quyền `view` trên module tương ứng truy cập.
  - [x] **Server Actions**: Tạo helper dùng chung `lib/action-permissions.ts` với hàm `verifyPermission(module, action)` thay thế `verifyAdmin()` cứng nhắc. Hàm mới kiểm tra cả role và user permissions.
  - [x] **`app/actions/menu.ts`**: Thay tất cả `verifyAdmin()` → `verifyPermission('menu', action)` với action phù hợp (create/edit/delete).
  - [x] **`app/actions/recipe.ts`**: Thay `verifyAdmin()` → `verifyPermission('recipes', 'edit')`.
  - [x] **`app/actions/inventory.ts`**: Thay `verifyAdmin()` → `verifyPermission('inventory', action)`.
  - [x] **`app/actions/staff.ts`**: Thay `verifyAdmin()` → `verifyPermission('staff', action)` theo từng operation (view/create/edit/delete).

## Phase 14: Quản Lý Ca Làm Việc, Phân Ca & Chấm Công (Work Shifts, Scheduling & Timekeeping)

- [x] **Task 14.1: Migration Database Schema Ca Làm Việc & Chấm Công**
  - [x] Viết script SQL migration tạo bảng `work_shifts`:
    - `id`
    - `name`
    - `start_time`
    - `end_time`
    - `is_active`
    - `created_at`
    - `updated_at`

  - [x] Viết script SQL migration tạo bảng `staff_schedules`:
    - `id`
    - `staff_id`
    - `shift_id`
    - `work_date`
    - `status`
    - `note`
    - `created_at`
    - `updated_at`

  - [x] Viết script SQL migration tạo bảng `timekeepings`:
    - `id`
    - `staff_id`
    - `shift_id`
    - `check_in_at`
    - `check_out_at`
    - `total_hours`
    - `status`
    - `note`
    - `created_at`
    - `updated_at`

  - [x] Thiết lập Foreign Key giữa các bảng.
  - [x] Thiết lập Index cho các trường thường xuyên truy vấn:
    - `staff_id`
    - `shift_id`
    - `work_date`
    - `check_in_at`
  - [x] Thiết lập Unique/Constraint để tránh phân trùng ca không hợp lệ.
  - [x] Thiết lập RLS phù hợp với hệ thống hiện tại.
  - [x] Không làm ảnh hưởng đến schema và dữ liệu hiện tại.

- [x] **Task 14.2: Cấu Hình Danh Mục Ca Làm Việc**
  - [x] Tạo giao diện tại:
    - `app/(dashboard)/staff/shifts/page.tsx`

  - [x] Cấu hình các ca mặc định:
    - [x] Ca sáng: `06:00 - 14:00`
    - [x] Ca chiều: `14:00 - 18:00`
    - [x] Ca tối: `18:00 - 22:00`

  - [x] Cho phép Admin:
    - [x] Tạo ca làm việc.
    - [x] Chỉnh sửa ca làm việc.
    - [x] Bật/tắt ca làm việc.
    - [x] Xóa ca chưa được sử dụng.
    - [x] Xem danh sách ca.

  - [x] Không cho phép xóa ca đã có dữ liệu lịch làm việc/chấm công nếu việc xóa gây mất tính toàn vẹn dữ liệu.
  - [x] Sử dụng Time Input phù hợp thay vì nhập thời gian dạng text tự do.

- [x] **Task 14.3: Lập Lịch & Phân Ca Cho Nhân Viên**
  - [x] Xây dựng Weekly Shift Roster.
  - [x] Hiển thị lịch theo:
    - [x] Nhân viên.
    - [x] Ngày.
    - [x] Ca.
  - [x] Cho phép Admin:
    - [x] Phân ca cho nhân viên.
    - [x] Thay đổi ca.
    - [x] Hủy lịch.
    - [x] Thêm ghi chú.
  - [x] Hiển thị trạng thái lịch:
    - [x] Đã phân ca.
    - [x] Nghỉ.
    - [x] Hủy.
    - [x] Vắng.
  - [x] Không cho phép một nhân viên có các ca bị trùng thời gian.
  - [x] Hỗ trợ xem lịch theo tuần.
  - [x] Sử dụng timezone `Asia/Ho_Chi_Minh`.

- [x] **Task 14.4: Chấm Công Thông Minh (Thay Thế Mã PIN Bằng Face-api.js & QR Code)**
  - [x] Loại bỏ hoàn toàn phương thức check-in bằng Passcode/PIN để ngăn nhân viên chấm công hộ nhau.
  - [x] Đặt chức năng chấm công trên Header với giao diện quét QR di động và Camera trực tiếp trên máy POS (`TimekeepingModal.tsx`).
  - [x] Tự động lấy thời gian thực tế từ hệ thống theo timezone `Asia/Ho_Chi_Minh`.
  - [x] Tự động xác định ca làm việc tương ứng (từ lịch phân ca hoặc ca gần nhất).
  - [x] Tự động tính `total_hours`.
  - [x] Tự động phát hiện: Đúng giờ, Đi trễ, Về sớm, Đi trễ và về sớm, Không check-out.
  - [x] Không cho phép một nhân viên có nhiều phiên Check-in chưa Check-out (chặn duplicate Check-in).
  - [x] Tích hợp kiểm tra điều kiện ca và xác thực an toàn phía server.

- [x] **Task 14.5: Báo Cáo Chấm Công Tháng**
  - [x] Tạo màn hình:
    - `app/(dashboard)/staff/attendance/page.tsx`

  - [x] Hiển thị:
    - [x] Nhân viên.
    - [x] Ngày làm.
    - [x] Ca làm.
    - [x] Check-in.
    - [x] Check-out.
    - [x] Tổng giờ làm.
    - [x] Trạng thái.
    - [x] Ghi chú.

  - [x] Bộ lọc:
    - [x] Tháng.
    - [x] Nhân viên.
    - [x] Ca.
    - [x] Trạng thái.

  - [x] Hiển thị tổng hợp:
    - [x] Tổng số ngày làm.
    - [x] Tổng số giờ.
    - [x] Số ngày đi trễ.
    - [x] Số ngày về sớm.
    - [x] Số ngày vắng.
  - [x] Chỉ Admin/Manager có quyền xem báo cáo đầy đủ.
  - [x] Staff chỉ được xem dữ liệu chấm công của chính mình nếu hệ thống yêu cầu.

- [x] **Task 14.6: Audit & Kiểm Tra Phase 14**
  - [x] Kiểm tra Foreign Key.
  - [x] Kiểm tra RLS.
  - [x] Kiểm tra quyền Admin/Staff.
  - [x] Kiểm tra bảo mật PIN.
  - [x] Kiểm tra timezone `Asia/Ho_Chi_Minh`.
  - [x] Kiểm tra Check-in/Check-out.
  - [x] Kiểm tra tính giờ làm.
  - [x] Kiểm tra đi trễ/về sớm.
  - [x] Kiểm tra duplicate Check-in.
  - [x] Kiểm tra duplicate Shift.
  - [x] Kiểm tra các trường hợp không có lịch phân ca.
  - [x] Kiểm tra trường hợp nhân viên không Check-out.
  - [x] Kiểm tra các trường hợp giao ngày/ca.
  - [x] Đảm bảo không ảnh hưởng đến các Phase/POS hiện tại.

- [x] **Task 14.7: Chuẩn Hóa shadcn DatePicker & MonthPicker**
  - [x] Cài đặt `@radix-ui/react-popover` và `react-day-picker`.
  - [x] Tạo `components/ui/popover.tsx` (shadcn Popover chuẩn).
  - [x] Tạo `components/ui/calendar.tsx` (shadcn Calendar với react-day-picker v10).
  - [x] Tạo `components/ui/date-picker.tsx` (DatePicker chọn ngày đơn, chuẩn shadcn).
  - [x] Tạo `components/ui/month-picker.tsx` (MonthPicker chọn tháng/năm với grid 12 tháng).
  - [x] Áp dụng `MonthPicker` cho bộ lọc tháng trong `AttendanceContainer.tsx`.
  - [x] Áp dụng `DatePicker` cho form check-in/check-out trong `AttendanceContainer.tsx`.
  - [x] Áp dụng `DatePicker` cho form phân ca trong `WeeklyRosterTab.tsx`.
  - [x] Tích hợp bộ đôi `DatePicker` ("Từ ngày" ➔ "Đến ngày") và các phím tắt nhanh ("Tuần trước", "Tuần này", "Tuần sau", "Tháng này") để lọc chi tiết khoảng thời gian trên bảng phân ca làm việc `WeeklyRosterTab.tsx`.
  - [x] Toàn bộ component dùng amber color theme nhất quán với hệ thống.
  - [x] TypeScript check pass 0 lỗi.

- [x] **Task 14.8: Tích Hợp Nhận Diện Khuôn Mặt (face-api.js) & QR Code Check-in Động**
  - [x] Viết script SQL migration `supabase/migrations/20261013000000_face_recognition_checkin.sql`:
    - [x] Cột `face_descriptor JSONB` (vector 128 chiều) và `face_registered_at TIMESTAMPTZ` trên `profiles`.
    - [x] Bảng `checkin_sessions` (token phiên có thời hạn, expires_at, is_used, used_by, used_at) kèm RLS và Indexes.
    - [x] Function Security Definer `get_registered_staff_face_descriptors()`.
  - [x] Thiết kế Widget mã QR động cố định ở góc màn hình `http://localhost:3000` (`components/checkin/CheckInQrWidget.tsx`):
    - [x] Tự động đổi mới token phiên mỗi 120 giây với thanh tiến trình đếm ngược realtime.
    - [x] Không chứa thông tin nhạy cảm của nhân viên.
    - [x] Hỗ trợ cấu hình IP LAN để điện thoại quét được qua Wi-Fi nội bộ quầy.
    - [x] Nút "Sao chép link" và "Mở thử" phục vụ kiểm thử nhanh.
  - [x] Xây dựng trang check-in di động `app/checkin/page.tsx` và camera component `components/checkin/FaceCheckInCamera.tsx`:
    - [x] Xử lý xin quyền camera (`getUserMedia`), thông báo thân thiện khi bị từ chối hoặc không có camera.
    - [x] Nạp mô hình AI face-api.js cục bộ (`/models/face-api`) gồm TinyFaceDetector, FaceLandmark68Net, FaceRecognitionNet.
    - [x] Khung oval định vị khuôn mặt trực quan, đổi màu phản hồi thời gian thực.
    - [x] Thuật toán chống giả mạo Liveness Detection: Thử thách tương tác ngẫu nhiên (chớp mắt - Eye Aspect Ratio EAR < 0.20, nghiêng đầu - Head Yaw ratio).
    - [x] Lấy mẫu trung bình đa vector để tăng độ chính xác trích xuất.
  - [x] Xác thực và xử lý nghiệp vụ phía Server (`app/actions/timekeeping.ts`):
    - [x] Kiểm tra tính hợp lệ và thời hạn token phiên check-in.
    - [x] So khớp khoảng cách vector Euclidean Distance phía server (ngưỡng an toàn 0.52).
    - [x] Kiểm tra điều kiện ca: Lịch phân ca hôm nay hoặc ca đang mở trong khung giờ.
    - [x] Chặn check-in trùng lặp (nếu đã có ca đang mở, hiển thị cảnh báo và đề xuất Check-out tan ca).
    - [x] Ghi nhận chấm công vào `timekeepings` và cập nhật `staff_schedules` sang `attended`.
    - [x] Hỗ trợ Check-out tan ca bằng khuôn mặt.
  - [x] Loại bỏ hoàn toàn phương thức check-in bằng Passcode/PIN:
    - [x] Cập nhật `components/layout/TimekeepingModal.tsx` trên Header: thay keypad PIN bằng QR quét điện thoại và Camera máy POS trực tiếp.
    - [x] Chặn mã PIN tại Server Action `checkInAction` để ngăn chặn nhân viên chấm công hộ nhau.
  - [x] Chức năng Đăng ký khuôn mặt nhân viên (`components/staff/RegisterFaceModal.tsx`):
    - [x] Cho phép Admin chụp qua webcam hoặc tải ảnh chân dung để trích xuất 128 vector đặc trưng.
    - [x] Hiển thị cột và huy hiệu trạng thái Face ID trong danh sách nhân sự `StaffTable.tsx`.
  - [x] Đảm bảo SSR-safe (dynamic import `ssr: false`), build production pass 100%.
  - [x] **Tối ưu nhận diện khuôn mặt (10/2026)**:
    - [x] `lib/face-recognition.ts`: Tăng `inputSize` từ 320→416, giảm `scoreThreshold` từ 0.5→0.35 để phát hiện khuôn mặt dễ hơn khi đeo kính; thêm hàm `averageDescriptors()` để tổng hợp nhiều frame.
    - [x] `app/actions/timekeeping.ts`: Nới lỏng `MATCH_THRESHOLD` từ 0.52→0.60 để nhận diện tốt hơn khi đeo kính (kính gây biến dạng embedding ~0.04-0.07); thêm multi-descriptor support (so khớp với từng vector trong danh sách, lấy khoảng cách nhỏ nhất).
    - [x] `components/staff/RegisterFaceModal.tsx`: Multi-shot enrollment thu thập 8 frames liên tiếp (thay vì 1 ảnh), tính average descriptor → vector ổn định hơn, đặc biệt khi đeo kính; progress bar trực quan trong quá trình chụp.
    - [x] `components/checkin/FaceCheckInCamera.tsx`: Giảm `DETECTION_INTERVAL_MS` từ 120→80ms (~12 FPS), nới lỏng EAR blink threshold (0.22/0.22 thay vì 0.20/0.24), nới lỏng head yaw threshold (0.58/0.42 thay vì 0.60/0.40); tăng buffer descriptor từ 2→4 frames trước khi verify; dùng average từ 5 frames thay vì 3.

    - [x] **Tối ưu lưu trữ phiên check-in (Slot-based UPSERT & Idle Pause)**:
      - [x] Chuyển đổi từ `INSERT` định kỳ mỗi 120s sang cơ chế **Slot-based UPSERT** (migration `20261014020000_checkin_sessions_slot_upsert.sql`): bảng `checkin_sessions` cố định 1 dòng duy nhất cho trạm POS (`station_id = 'pos_main'`), triệt tiêu 100% việc phình dữ liệu DB theo thời gian.
      - [x] Hỗ trợ `previous_token` + 60s grace period chống race condition khi đổi mã QR trùng thời điểm nhân viên vừa quét.
      - [x] Tối ưu `CheckInQrWidget.tsx`: Tự động ngưng đếm ngược và ngưng fetch API khi tab POS bị ẩn (`document.hidden`), tự động cập nhật lại mã mới khi active tab.
      - [x] Cập nhật TypeScript types trong `types/database.types.ts`, `npm run build` đạt 100% clean.

---

## Phase 15: Quản Lý Két Ca, Doanh Thu Trong Ca & Chốt Két Cuối Ca

- [x] **Task 15.1: Migration Database Schema Két Tiền & Kết Ca Bán Hàng (`cash_drawer_shifts`)**
  - [x] Viết script SQL migration `supabase/migrations/20261014030000_cash_drawer_shifts_schema.sql`:
    - [x] Tạo Enum `drawer_shift_status` ('open', 'closed').
    - [x] Tạo bảng `cash_drawer_shifts`:
      - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
      - `staff_id UUID REFERENCES profiles(id) ON DELETE SET NULL`
      - `shift_id UUID REFERENCES work_shifts(id) ON DELETE SET NULL`
      - `opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
      - `closed_at TIMESTAMPTZ`
      - `opening_cash NUMERIC(12, 2) NOT NULL DEFAULT 0` (Tiền mặt đầu ca khai báo)
      - `system_cash_sales NUMERIC(12, 2) DEFAULT 0` (Doanh thu tiền mặt hệ thống ghi nhận trong ca)
      - `system_bank_sales NUMERIC(12, 2) DEFAULT 0` (Doanh thu chuyển khoản hệ thống ghi nhận trong ca)
      - `actual_cash_counted NUMERIC(12, 2) DEFAULT 0` (Tiền mặt kiểm đếm thực tế khi chốt két)
      - `cash_difference NUMERIC(12, 2) DEFAULT 0` (Chênh lệch thừa/thiếu: `actual - (opening + system_cash)`)
      - `denomination_breakdown JSONB DEFAULT '{}'::jsonb` (Bảng kê chi tiết số tờ theo mệnh giá tiền VND: 500k, 200k, 100k, 50k, 20k, 10k, 5k, 2k, 1k)
      - `status drawer_shift_status NOT NULL DEFAULT 'open'`
      - `notes TEXT` (Ghi chú / Giải trình nguyên nhân chênh lệch két tiền)
      - `created_at TIMESTAMPTZ DEFAULT NOW()`
      - `updated_at TIMESTAMPTZ DEFAULT NOW()`
    - [x] Ràng buộc toàn vẹn dữ liệu: `CHECK (opening_cash >= 0)`, `CHECK (actual_cash_counted >= 0)`.
    - [x] Thiết lập Indexes tối ưu truy vấn: `idx_cash_drawer_shifts_staff`, `idx_cash_drawer_shifts_status`, `idx_cash_drawer_shifts_opened_at`.
    - [x] RLS Policies:
      - Admin: Toàn quyền truy vấn, tạo, chốt và kiểm toán tất cả ca két tiền.
      - Staff: Được xem và mở ca két tiền của mình, được cập nhật chốt ca đang mở của mình.
    - [x] Cập nhật TypeScript Database Types trong `types/database.types.ts`.

- [x] **Task 15.2: Server Actions Nghiệp Vụ Quản Lý Két Ca & Đối Soát Doanh Thu (`app/actions/cash-drawer.ts`)**
  - [x] Action `getCurrentDrawerShiftAction()`:
    - [x] Lấy phiên mở ca hiện tại (`status = 'open'`) trên trạm POS.
    - [x] Tự động tính toán doanh thu tạm tính realtime trong ca từ `opened_at` đến thời điểm hiện tại:
      - Doanh thu tiền mặt tạm tính (`tempCashSales`).
      - Doanh thu chuyển khoản tạm tính (`tempBankSales`).
      - Tổng số đơn hàng trong ca (`totalOrdersCount`).
      - Tiền mặt lý thuyết tạm tính hiện có trong két: `opening_cash + tempCashSales`.
  - [x] Action `openDrawerShiftAction(payload)`:
    - [x] Validate dữ liệu đầu vào Zod (`lib/validations/cash-drawer.ts`): `shiftId`, `openingCash >= 0`, `notes`.
    - [x] Chặn mở ca nếu đang có 1 ca bán hàng khác chưa chốt trên hệ thống (đảm bảo tính toàn vẹn két tiền).
    - [x] Gán `staff_id` từ phiên người dùng đăng nhập hiện tại (`auth.uid()`).
    - [x] Lưu bản ghi vào `cash_drawer_shifts` với `status = 'open'`.
    - [x] Revalidate đường dẫn `/pos`, `/staff/shifts` và layout.
  - [x] Action `closeDrawerShiftAction(payload)`:
    - [x] Validate dữ liệu: `shiftDrawerId`, `actualCashCounted >= 0`, `denominationBreakdown`, `notes`.
    - [x] Truy vấn chính xác tổng doanh thu thực tế từ `payments` trong thời gian ca mở `[opened_at, closed_at]`:
      - `systemCashSales`: Tổng tiền mặt thu được trong ca.
      - `systemBankSales`: Tổng tiền chuyển khoản ngân hàng / QR thu được trong ca.
    - [x] Tính toán công thức đối soát chốt két:
      - `expectedCash` = `opening_cash + systemCashSales`.
      - `cashDifference` = `actualCashCounted - expectedCash`.
    - [x] Bắt buộc nhập lý do giải trình trong `notes` nếu có chênh lệch tiền mặt (`cashDifference !== 0`).
    - [x] Cập nhật trạng thái ca sang `'closed'`, lưu `closed_at`, snapshot các chỉ số tài chính và bảng kê mệnh giá.
    - [x] Trả về kết quả đối soát chi tiết phục vụ in phiếu kết ca.
  - [x] Action `getDrawerShiftsHistoryAction(filters)`:
    - [x] Hỗ trợ phân trang, lọc theo: Khoảng ngày (`fromDate`, `toDate`), Nhân viên (`staffId`), Ca làm việc (`shiftId`), Trạng thái chênh lệch (`all`, `matched`, `discrepancy`).
    - [x] Thống kê tổng hợp: Tổng số ca chốt két, Tổng tiền mặt bán ra, Tổng tiền chuyển khoản, Tổng chênh lệch thừa/thiếu.

- [x] **Task 15.3: Giao Diện Mở Két Ca & Kiểm Soát Bán Hàng Tại Quầy POS**
  - [x] Xây dựng Modal Mở Ca `components/pos/OpenDrawerModal.tsx`:
    - [x] Nút bấm lớn, khoảng cách chuẩn touch-friendly cho màn hình cảm ứng tablet/POS.
    - [x] Tự động gợi ý ca làm việc tương ứng theo giờ hiện tại (từ `work_shifts`).
    - [x] Ô nhập số tiền mặt đầu ca (Opening Cash Float) kèm các nút bấm nhanh: `200,000đ`, `500,000đ`, `1,000,000đ`, `2,000,000đ`.
    - [x] Ô nhập ghi chú đầu ca.
    - [x] Nút bấm nổi bật "Bắt Đầu Ca Bán Hàng" kèm loading feedback.
  - [x] Tích hợp kiểm tra phiên ca tại màn hình bán hàng `app/(dashboard)/pos/page.tsx`:
    - [x] Nếu chưa có ca mở: Hiển thị cảnh báo trực quan "Két tiền chưa mở ca" trên giao diện POS.
    - [x] Tự động nhắc nhở mở ca khi thu ngân bấm thanh toán đơn hàng (chặn thanh toán khi két chưa mở ca để bảo toàn tính đối soát).
    - [x] Cung cấp nút mở ca nhanh ngay trên giao diện giỏ hàng / thanh toán.

- [x] **Task 15.4: Widget Theo Dõi Két Ca & Doanh Thu Trong Ca Realtime Trên Header**
  - [x] Bổ sung trạng thái két ca trên `components/layout/Header.tsx`:
    - [x] Khi ca đang mở: Hiển thị Badge "Ca Sáng - Đang Mở", số tiền két hiện tại tạm tính và thời gian hoạt động.
    - [x] Khi ca chưa mở: Hiển thị nút "Mở Ca Bán Hàng" màu hổ phách nhấp nháy thu hút sự chú ý.
  - [x] Component Popover / Drawer xem nhanh tình trạng ca `components/pos/CurrentShiftDrawer.tsx`:
    - [x] Hiển thị chi tiết: Tiền mặt đầu ca, Doanh thu tiền mặt tạm tính, Doanh thu chuyển khoản tạm tính, Tiền mặt dự kiến hiện có trong két, Tổng số đơn đã bán.
    - [x] Nút "Chốt Két / Kết Ca" kích hoạt quy trình kiểm đếm bàn giao cuối ca.

- [x] **Task 15.5: Giao Diện Chốt Két, Bảng Đếm Mệnh Giá Tiền VND & Đối Soát Trực Quan**
  - [x] Xây dựng Modal Chốt Két `components/pos/CloseDrawerModal.tsx`:
    - [x] **Bảng kiểm đếm mệnh giá tiền Polymer Việt Nam (Denomination Counter Grid)**:
      - Danh sách 9 mệnh giá: 500,000đ, 200,000đ, 100,000đ, 50,000đ, 20,000đ, 10,000đ, 5,000đ, 2,000đ, 1,000đ.
      - Nhập số lượng tờ cho từng mệnh giá -> Tự động tính thành tiền từng loại và cộng dồn vào `actual_cash_counted` theo thời gian thực.
      - Hỗ trợ nút "Nhập trực tiếp tổng tiền" cho trường hợp đếm nhanh bằng máy đếm tiền.
    - [x] **Khối đối soát tài chính trực quan (Visual Reconciliation Summary)**:
      - Tiền mặt đầu ca (+)
      - Doanh thu tiền mặt ghi nhận trong ca (+)
      - Tiền mặt lý thuyết phải có trong két (=)
      - Tiền mặt thực tế kiểm đếm (-)
      - **Chênh lệch tiền mặt (Cash Difference)**:
        - Khớp tuyệt đối (0đ): Badge màu xanh lá "✓ Khớp tiền tuyệt đối".
        - Thừa tiền (> 0đ): Badge màu xanh dương "+X đ (Thừa tiền)".
    - [x] **Khấu trừ tiền chuyển khoản xác nhận thủ công / chụp màn hình (Bank Transfer Deduction)**:
      - Hỗ trợ nhập số tiền chuyển khoản cần trừ khỏi két (khách chuyển khoản một số tiền khác hoặc nhân viên kiểm tra xác thực bằng chụp màn hình).
      - Nút bấm nhanh điền toàn bộ doanh thu CK hệ thống hoặc đặt lại 0đ.
      - Tự động trừ trực tiếp vào công thức đối soát két: `expectedCash = Math.max(0, openingCash + systemCashSales - bankTransferDeduction)`.
      - Khi đã trừ số tiền chuyển khoản khớp thực tế (`cashDifference === 0`), hệ thống coi như cân bằng và cho phép chốt ca ngay không cần giải trình.
    - [x] Ô nhập ghi chú giải trình chênh lệch (bắt buộc khi có chênh lệch tiền mặt sau khấu trừ).
    - [x] Nút xác nhận: "Xác Nhận Chốt Két & In Phiếu Bàn Giao".

- [x] **Task 15.6: Mẫu In Phiếu Bàn Giao Kết Ca Chuẩn POS K80 (`components/pos/ShiftHandoverReceipt.tsx`)**
  - [x] Thiết kế mẫu in phiếu nhiệt K80 (80mm) chuyên nghiệp cho F&B:
    - [x] Tiêu đề thương hiệu E-MIX COFFEE - BIÊN BẢN BÀN GIAO KẾT CA BÁN HÀNG.
    - [x] Thông tin phiên ca: Mã phiên ca, Ca làm việc, Thu ngân mở/đóng, Giờ mở - Giờ đóng ca, Thời gian in.
    - [x] Báo cáo doanh số ca:
      - Tiền mặt đầu ca (Opening Cash).
      - Doanh thu tiền mặt (kèm số đơn tiền mặt).
      - Doanh thu chuyển khoản / QR (kèm số đơn chuyển khoản).
      - Tổng doanh thu bán hàng của ca.
    - [x] Báo cáo kiểm đếm & đối soát két tiền:
      - Tiền mặt lý thuyết trong két.
      - Tiền mặt thực tế kiểm đếm.
      - Chênh lệch thừa / thiếu.
      - Chi tiết bảng kê mệnh giá tiền (nếu có kiểm đếm chi tiết).
      - Ghi chú giải trình chênh lệch.
    - [x] Khu vực ký tên xác nhận: Chữ ký Nhân viên bàn giao (Thu ngân) & Nhân viên nhận bàn giao (Quản lý / Thu ngân ca tiếp theo).
  - [x] Tự động kích hoạt hộp thoại in `window.print()` sau khi đóng ca thành công, hỗ trợ in lại từ lịch sử.

- [x] **Task 15.7: Màn Hình Quản Lý & Lịch Sử Kết Ca Dành Cho Quản Trị (`app/(dashboard)/staff/drawer-shifts/page.tsx`)**
  - [x] Xây dựng trang Quản lý Lịch sử Kết Ca:
    - [x] Bảng danh sách phiên kết ca: Mã ca, Ngày làm việc, Tên ca, Nhân viên, Thời gian mở/đóng, Tiền đầu ca, Doanh thu tiền mặt, Doanh thu CK, Tiền thực tế, Chênh lệch tiền, Trạng thái (Đang mở / Đã đóng).
    - [x] Badge cảnh báo trực quan các phiên ca bị lệch tiền để Quản lý phát hiện và kiểm toán nhanh.
    - [x] Bộ lọc nâng cao: Khoảng thời gian (DatePicker từ ngày - đến ngày, phím tắt nhanh: Hôm nay, Tuần này, Tháng này), Nhân viên, Ca làm việc, Trạng thái chênh lệch (Tất cả, Khớp tiền, Lệch tiền).
    - [x] Thẻ KPI tổng kết nhanh: Tổng số ca đã đóng, Tổng doanh thu tiền mặt, Tổng doanh thu chuyển khoản, Tổng chênh lệch ròng.
    - [x] Modal / Drawer chi tiết phiên ca: Xem danh sách các đơn hàng phát sinh trong ca, chi tiết bảng kê mệnh giá và nút "In lại phiếu bàn giao".
  - [x] Cập nhật Navigation trong `components/layout/AppSidebar.tsx`:
    - [x] Thêm mục "Két Ca & Chốt Ca" vào nhóm "Vận Hành Quầy" hoặc "Quản Trị Hệ Thống" (phân quyền module `shifts` / `reports`).

- [x] **Task 15.8: Audit Nghiệp Vụ, Toàn Vẹn Dữ Liệu & Quality Gate Phase 15**
  - [x] Kiểm tra ràng buộc RLS, quyền truy cập của Admin và Staff.
  - [x] Kiểm tra tính chính xác tuyệt đối của công thức tính doanh thu và chênh lệch tiền mặt.
  - [x] Kiểm tra các ca làm việc qua đêm hoặc giao ngày theo múi giờ `Asia/Ho_Chi_Minh`.
  - [x] Kiểm tra khả năng xử lý đồng thời, chống race condition khi mở nhiều tab.
  - [x] Chạy `npm run build` đảm bảo 100% pass, 0 lỗi TypeScript, 0 lỗi Linting.

---

## Phase 16: Kiểm Thử Tích Hợp Toàn Diện Giai Đoạn 2, Tối Ưu UX & Nghiệm Thu

- [ ] **Task 16.1: Kiểm Thử Luồng Khép Kín Kho & Định Lượng**
  - [ ] Kiểm thử tạo đơn hàng POS -> Bán nhiều size/topping -> Trừ kho tự động chính xác từng gram/ml nguyên liệu -> Hủy đơn hoàn kho tức thì.
  - [ ] Kiểm thử cảnh báo nguyên liệu chạm ngưỡng tối thiểu và hết hàng trên POS.

- [ ] **Task 16.2: Kiểm Thử Luồng Tài Chính Giá Vốn COGS & Lợi Nhuận**
  - [ ] Kiểm tra tính chính xác của công thức tính COGS, Lợi nhuận gộp và Tỷ suất lợi nhuận trên Dashboard.
  - [ ] Đảm bảo dữ liệu snapshot COGS không bị ảnh hưởng khi giá nhập nguyên liệu thay đổi sau đó.

- [x] **Task 16.3: Kiểm Thử Luồng Nhân Sự, Phân Quyền, Chấm Công & Đóng Ca**
  - [x] Đăng nhập kiểm tra phân quyền tài khoản Admin vs Staff.
  - [x] Tối ưu `getRosterStaffListAction` cho module Ca làm việc: nhân viên tải thành công danh sách ca trực (`shifts.view`) mà không bị chặn bởi quyền `staff.view`.
  - [x] Tự động lọc bỏ tài khoản Admin khỏi danh sách phân ca và hiển thị ca làm việc.
  - [x] Kiểm thử chấm công Check-in / Check-out và đối soát kết ca tiền mặt bàn giao.
  - [x] **Chuẩn hóa phân quyền 4 actions (Xem, Thêm, Sửa, Xóa) trên Phase 14 & Phase 15**:
    - [x] Bổ sung `/staff/drawer-shifts` vào `moduleMap` trong `middleware.ts`.
    - [x] Phân tách độc lập 4 quyền `canView`, `canCreate`, `canEdit`, `canDelete` trên giao diện (`ShiftsContainer`, `ShiftManagementTab`, `WeeklyRosterTab`, `AttendanceContainer`, `DrawerShiftsContainer`).
    - [x] Đảm bảo Server Actions dùng `createAdminClient() || supabase` để tránh bị chặn bởi Postgres RLS khi thao tác ghi dữ liệu đã được xác thực qua RBAC.
  - [x] **Tách module "Ca làm & Két tiền" thành 2 module riêng biệt:**
    - [x] **`shifts` (Ca Làm & Lịch Trực)**: Quản lý ca làm, phân ca hàng tuần (roster), chấm công PIN & Face check-in (Phase 14). Đầy đủ 4 actions: `view`, `create`, `edit`, `delete`.
    - [x] **`cash_drawer` (Két Tiền & Chốt Ca)**: Mở két đầu ca, kiểm đếm tiền mặt, chốt két, đối soát doanh thu, lịch sử kết ca và kiểm toán (Phase 15). Đầy đủ 4 actions: `view`, `create`, `edit`, `delete` (`deleteDrawerShiftAction`).
    - [x] Tách độc lập trong `types/database.types.ts`, `lib/auth-permissions.ts`, `middleware.ts`, `AppSidebar.tsx`, `RolePermissionMatrix.tsx` (10 modules x 4 actions = 40 quyền), `UserPermissionPanel.tsx` (10 modules x 4 actions = 40 quyền).
    - [x] Tạo migration `20261017000000_separate_cash_drawer_module.sql` sao chép quyền cũ sang `cash_drawer` cho roles và users hiện hữu.
  - [x] **Thống nhất thông báo chặn truy cập cho toàn bộ modules:**
    - [x] Chuẩn hóa toàn bộ nội dung thông báo khi không có quyền thành: `"Bạn không có quyền truy cập"`.
    - [x] Tạo reusable component `components/common/AccessDenied.tsx` áp dụng trên toàn bộ các trang (`/staff/drawer-shifts`, `/staff/shifts`, `/staff/attendance`, `/staff`, `/inventory`, `/dashboard`, `/menu/products`, `/kitchen`, `/orders`, `/pos`).
    - [x] Cập nhật helper `lib/action-permissions.ts` và Server Actions trả về error: `"Bạn không có quyền truy cập"`.

- [x] **Task 16.5: Chuẩn Hóa & Tích Hợp DateRangePicker Toàn Hệ Thống**
  - [x] Sửa lỗi cú pháp TS2554 (`useRef` thiếu default value) trong `components/ui/date-range-picker.tsx`.
  - [x] Việt hóa toàn diện DateRangePicker: preset ngày (Hôm nay, Hôm qua, 7 ngày qua, 14 ngày qua, 30 ngày qua, Tuần này, Tuần trước, Tháng này, Tháng trước), định dạng hiển thị `dd/MM/yyyy`, nhãn nút bấm "Áp Dụng", "Hủy", switch "So sánh kỳ trước".
  - [x] Nâng cấp Server Action `getOrdersAction` và giao diện `OrdersTableContainer.tsx`: tích hợp `DateRangePicker` kết hợp các nút chọn nhanh, cho phép lọc đơn hàng theo khoảng ngày tùy ý.
  - [x] Nâng cấp Server Action `getDashboardAnalyticsAction`, biểu đồ `FinancialProfitChart` và `DashboardContainer.tsx`: hỗ trợ lọc thống kê doanh thu & giá vốn theo khoảng ngày tùy ý và so sánh với kỳ trước (`showCompare`).
  - [x] Tích hợp `DateRangePicker` thay thế bộ đôi `DatePicker` rời rạc trên `DrawerShiftsContainer.tsx` (quản lý ca tiền két) và `WeeklyRosterTab.tsx` (lịch phân ca làm việc).
  - [x] Tích hợp `DateRangePicker` vào bộ lọc lịch sử biến động kho hàng `InventoryTransactionsTable.tsx`.
  - [x] Chạy kiểm thử TypeScript và build `npm run build` thành công 100%, 0 lỗi.

- [x] **Task 16.6: Tối Ưu Hóa UI/UX Toàn Diện: SearchableSelect, SearchInput & Server-side Loading States**
  - [x] **Component SearchableSelect thông minh ([components/ui/searchable-select.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/ui/searchable-select.tsx))**:
    - [x] Giải quyết triệt để vấn đề dropdown dài khó cuộn tìm kiếm khi số lượng data lớn.
    - [x] Hỗ trợ ô tìm kiếm từ khóa với icon clear nhanh, tự động chuẩn hóa tiếng Việt không dấu (gõ "sua" ra "Sữa tươi").
    - [x] Tích hợp trên các modal điều chỉnh & phân công:
      - [x] [StockAdjustmentModal.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/inventory/StockAdjustmentModal.tsx): Chọn nguyên liệu kiểm kê kho.
      - [x] [StockImportModal.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/inventory/StockImportModal.tsx): Chọn nguyên liệu nhập kho.
      - [x] [ProductRecipeModal.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/ProductRecipeModal.tsx): Chọn nguyên liệu định lượng công thức món.
      - [x] [ToppingRecipeModal.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/ToppingRecipeModal.tsx): Chọn nguyên liệu định lượng topping.
      - [x] [WeeklyRosterTab.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/shifts/WeeklyRosterTab.tsx): Chọn nhân viên phân ca làm việc.
      - [x] [AttendanceContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/attendance/AttendanceContainer.tsx): Chọn nhân viên bổ sung/sửa chấm công thủ công.
  - [x] **Component SearchInput tích hợp nút Clear ([components/ui/search-input.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/ui/search-input.tsx))**:
    - [x] Tự động hiển thị nút xóa (X) ở cuối input khi có nội dung và ẩn đi khi ô tìm kiếm rỗng.
    - [x] Áp dụng đồng bộ trên toàn bộ các trang và bảng dữ liệu:
      - [x] [OrdersTableContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/orders/OrdersTableContainer.tsx) (Tìm mã đơn, thẻ rung, thu ngân).
      - [x] [ProductsTableContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/products/ProductsTableContainer.tsx) (Tìm kiếm món ăn).
      - [x] [ToppingsTableContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/toppings/ToppingsTableContainer.tsx) (Tìm kiếm topping).
      - [x] [CategoriesTableContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/categories/CategoriesTableContainer.tsx) (Tìm kiếm danh mục).
      - [x] [InventoryContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/inventory/InventoryContainer.tsx) (Tìm nguyên liệu tồn kho).
      - [x] [InventoryTransactionsTable.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/inventory/InventoryTransactionsTable.tsx) (Tìm lịch sử biến động kho).
      - [x] [StaffContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/staff/StaffContainer.tsx) (Tìm nhân sự).
      - [x] [UserPermissionPanel.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/staff/UserPermissionPanel.tsx) (Tìm nhân viên phân quyền).
      - [x] [ProductProfitAnalysisTable.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/dashboard/ProductProfitAnalysisTable.tsx) (Tìm món phân tích lợi nhuận).
      - [x] [ProductSearch.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/pos/ProductSearch.tsx) (Tìm món quầy bán hàng POS).
      - [x] [MenuManagementContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/menu/MenuManagementContainer.tsx).
  - [x] **Bổ sung Loading States & Route Skeletons cho các phần còn thiếu**:
    - [x] Tạo file loading route chuyên dụng:
      - [x] [app/(dashboard)/staff/shifts/loading.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/app/%28dashboard%29/staff/shifts/loading.tsx) cho route ca làm việc & lịch trực.
      - [x] [app/(dashboard)/staff/attendance/loading.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/app/%28dashboard%29/staff/attendance/loading.tsx) cho route chấm công & điểm danh.
      - [x] [app/(dashboard)/staff/drawer-shifts/loading.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/app/%28dashboard%29/staff/drawer-shifts/loading.tsx) cho route két tiền & chốt ca.
    - [x] Bổ sung skeleton / spinner phản hồi trực quan khi fetch dữ liệu từ server:
      - [x] [OrdersTableContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/orders/OrdersTableContainer.tsx): Table row skeleton khi đổi khoảng ngày / làm mới.
      - [x] [WeeklyRosterTab.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/shifts/WeeklyRosterTab.tsx): Roster grid skeleton khi chuyển tuần hoặc dời ngày.
      - [x] [AttendanceContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/attendance/AttendanceContainer.tsx): Table skeleton khi chuyển tháng / bộ lọc nhân viên / ca làm việc.
      - [x] [DashboardContainer.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/dashboard/DashboardContainer.tsx): Hiệu ứng làm mờ chuyển tiếp (`isPending`) khi tính toán lại số liệu COGS và doanh thu.
  - [x] Chạy `npm run build` xác thực 100% pass, 0 lỗi TypeScript, 0 lỗi Linting.

---

## Cải Tiến UX Xuất Dữ Liệu Excel/CSV

- [x] **Tạo component `ExportExcelDialog` dùng chung** ([export-excel-dialog.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/ui/export-excel-dialog.tsx)):
  - [x] Modal preview trước khi tải xuống: user thấy cấu trúc file, danh sách sheet, số dòng dữ liệu và các cột.
  - [x] Toggle chọn sheet nào muốn xuất (checkbox per sheet, hỗ trợ sheet bắt buộc `required`).
  - [x] Chọn định dạng: Excel (.xlsx) hoặc CSV (.csv); CSV hiển thị cảnh báo chỉ xuất sheet đầu tiên.
  - [x] Preview tên file kèm extension; loading state trong nút "Tải xuống"; đóng bằng Escape/backdrop/Hủy.

- [x] **Tích hợp vào `ProductProfitAnalysisTable`** ([ProductProfitAnalysisTable.tsx](file:///d:/IT/PROJECT/emix-coffee-pos/components/dashboard/ProductProfitAnalysisTable.tsx)):
  - [x] Thay 2 nút riêng biệt "Xuất Excel" + "CSV" bằng 1 nút "Xuất dữ liệu" mở dialog.
  - [x] Refactor thành 3 builder functions: `buildProductSheetData`, `buildCategorySheetData`, `buildSummarySheetData`.
  - [x] Unified `handleExport` handler xử lý cả xlsx (chọn lọc sheet) và csv (sheet đầu tiên).

---

## Phase 17: Đóng Gói Database Final & Tài Liệu Bàn Giao Triển Khai Hệ Thống

- [x] **Task 17.1: Tổng Hợp Cơ Sở Dữ Liệu Hoàn Chỉnh (`emix_coffee_db_final.sql`)**
  - [x] Hợp nhất toàn bộ 18 migrations từ trước đến nay thành 1 file SQL duy nhất chạy được độc lập.
  - [x] Đầy đủ 22 bảng, enums, khóa ngoại, chỉ mục hiệu năng (indexes), storage buckets (`product-images`).
  - [x] Bảo mật RLS toàn diện và các hàm Security Definer: `is_admin()`, `has_module_permission()`, `get_registered_staff_face_descriptors()`, `cleanup_checkin_sessions()`.
  - [x] Phân định rõ ràng 2 nhóm seed data: Seed hệ thống bắt buộc (Roles, 40 quyền RBAC, Ca làm việc, Checkin Slot) và Seed thực đơn mẫu khởi tạo.
  - [x] Hướng dẫn query SQL gắn tài khoản Admin đầu tiên vào `profiles`.
  - [x] Đặt file tại cả thư mục gốc `emix_coffee_db_final.sql` và `supabase/emix_coffee_db_final.sql`.

- [x] **Task 17.2: Viết Tài Liệu Hướng Dẫn Cài Đặt & Vận Hành Bàn Giao Đa Thiết Bị (`README.md`)**
  - [x] Viết tài liệu tiếng Việt chi tiết, bài bản chuẩn quản trị viên và kỹ thuật viên triển khai.
  - [x] Hướng dẫn cấu hình biến môi trường `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
  - [x] Hướng dẫn chạy SQL trên Supabase Dashboard và thiết lập tài khoản Admin đầu tiên.
  - [x] Hướng dẫn cài đặt trạm máy thực tế: Trạm thu ngân POS Kiosk, Màn hình Barista KDS, Tablet điểm danh chấm công Face AI / QR, Máy tính quản lý.
  - [x] Hướng dẫn cấu hình máy in hóa đơn nhiệt K80 và ngăn kéo đựng tiền tự động bật mở.
  - [x] Hướng dẫn chi tiết quy trình nghiệp vụ 8 bước: Mở két đầu ca ➔ Bán hàng ➔ Điều phối KDS ➔ Quản lý menu & BOM ➔ Trừ kho tự động ➔ Báo cáo lãi gộp ➔ Nhân sự & chấm công ➔ Chốt két cuối ca đối soát tiền mặt.
  - [x] Hướng dẫn lệnh khởi chạy production và tự động chạy cùng Windows (PM2 / Startup).
  - [x] Bộ câu hỏi xử lý sự cố thường gặp (Troubleshooting / FAQ).

---

## Cải Tiến UX Kho Hàng - Xem Chi Tiết Phiếu Nhập/Xuất

- [x] **Thêm chức năng xem chi tiết từng dòng biến động tồn kho** (`InventoryTransactionsTable`, `TransactionDetailDialog`):
  - [x] Tạo component `TransactionDetailDialog.tsx`: dialog xem chi tiết phiếu nhập/xuất với giao diện phân biệt màu sắc theo loại giao dịch (import/export/adjustment/waste/sale_deduction/order_refund).
  - [x] Dialog hiển thị đầy đủ: tên nguyên liệu, SKU, số lượng biến động (có dấu +/-), đơn giá vốn, thành tiền, ghi chú, người thực hiện, thời gian, mã giao dịch.
  - [x] Tích hợp nút "Chi tiết" (icon Eye) vào mỗi row của `InventoryTransactionsTable`, hover effect amber nhất quán với design system.

---

## Cập Nhật Nghiệp Vụ Kho: Bật Lại Tiêu Hao Bán Hàng Tự Động

- [x] **Bật lại `deductInventoryForOrder` khi thanh toán đơn hàng** (`app/actions/payment.ts`):
  - [x] Thêm import `deductInventoryForOrder` từ `@/app/actions/inventory`.
  - [x] Gọi `deductInventoryForOrder(orderId, user.id)` sau bước 5 (insert payment) trong `completePaymentAction`.
  - [x] Thiết kế non-blocking: lỗi trừ kho chỉ log warning, **không chặn** luồng thanh toán — đảm bảo trải nghiệm thu ngân không bị ảnh hưởng.
  - [x] Log chi tiết nguyên liệu không đủ tồn kho ra console để admin theo dõi.
  - [x] Công thức đầy đủ: **Tồn cuối = Tồn đầu + Nhập - Xuất - Tiêu hao (bán hàng tự động) + Điều chỉnh kiểm kê**.

---

## Cập Nhật UX Form Quy Cách Kho Hàng

- [x] **Tối ưu hướng dẫn & chú thích quy cách đóng gói / chuyển đổi đơn vị kho** (`StockImportModal.tsx`, `IngredientModal.tsx`):
  - [x] Bổ sung banner hướng dẫn nguyên tắc nhập quy cách trực quan, ngắn gọn kèm ví dụ cụ thể (Mua 10 thùng, 1 thùng = 24 lon ➔ Tồn kho tự nhân 240 lon).
  - [x] Làm rõ nhãn trường `Quy cách (1 kiện = ? đơn vị kho)` kèm placeholder và helper text giải thích công thức: `Tồn kho = Số lượng mua × Quy cách`.
  - [x] Thêm ghi chú lưu ý chọn đơn vị cơ sở nhỏ nhất (g, ml, lon...) khi tạo nguyên liệu và nhắc người dùng bật công cụ quy đổi nếu mua theo kiện/hộp.
  - [x] Trực quan hóa công thức tính trong hộp tóm tắt (Tổng tiền mua, Tồn kho quy đổi, Đơn giá vốn tính vào kho) giúp người dùng kiểm tra ngay trước khi lưu.

---

## Cập Nhật Bán Hàng: Khóa Món & Ngăn Thêm Vào Giỏ Khi Tạm Hết Nguyên Liệu

- [x] **Ngăn chặn click và thêm vào giỏ hàng đối với món tạm hết nguyên liệu** (`ProductCard.tsx`, `ProductCustomizationModal.tsx`, `PosContainer.tsx`, `CartSheet.tsx`, `CartItemRow.tsx`):
  - [x] **Khóa thẻ món ăn trên ProductCard:** Khi `isOutOfStock`, thẻ chuyển sang trạng thái mờ (`opacity-60`), con trỏ cấm (`cursor-not-allowed`), overlay hiển thị "TẠM HẾT NGUYÊN LIỆU - Không thể gọi món", ẩn nút thêm nhanh, vô hiệu hóa click & phím bấm (Enter/Space) kèm thông báo toast cảnh báo nếu người dùng chạm vào.
  - [x] **Khóa trong ProductCustomizationModal:** Nút "Thêm Vào Đơn" bị vô hiệu hóa (`disabled`), đổi sang nhãn "Tạm Hết Nguyên Liệu" kèm icon cảnh báo, stepper tăng/giảm số lượng bị khóa, chặn hoàn toàn việc submit vào giỏ hàng.
  - [x] **Bảo vệ nhiều lớp tại PosContainer:** Chặn `handleSelectProduct` (không mở modal), chặn `handleAddToCart`, kiểm tra giỏ hàng trước khi checkout và cảnh báo nếu có món hết nguyên liệu tồn đọng trong đơn.
  - [x] **Khóa trong giỏ hàng (CartItemRow):** Nếu món trong giỏ hàng bị hết nguyên liệu, gắn nhãn đỏ "Tạm hết nguyên liệu", khóa nút `+` (tăng số lượng).
  - [x] **Đồng bộ tồn kho Realtime:** Lắng nghe biến động bảng `ingredients` qua Supabase Realtime và tự động gọi `refreshStockStatus()` ngay sau khi thanh toán thành công để cập nhật tức thì trạng thái hết nguyên liệu trên POS mà không cần tải lại trang.

---

## Cập Nhật Demo Live: Điền Sẵn Thông Tin Đăng Nhập

- [x] **Điền sẵn tài khoản demo vào form đăng nhập** (`app/login/page.tsx`):
  - [x] Cấu hình `defaultValues` cho `useForm` với email `admin@emixcoffee.com` và mật khẩu `12345678` để người dùng có thể nhấn đăng nhập ngay khi vào màn hình `/login` trong bản live demo.

