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
    - [x] Seed 6 Danh mục mẫu: *Cà phê, Trà, Matcha, Đá xay, Nước khác, Bánh*.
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

- [x] **Task 2.3: Layout Chung & Thanh Header Nhân Viên (App Shell)**
  - [x] Xây dựng `components/layout/Header.tsx` hiển thị tên nhân viên, vai trò (Admin / Staff), thời gian trực ca.
  - [x] Nút Chuyển đổi nhanh giữa màn hình POS (Bán hàng), Pha chế (`/kitchen`), Lịch sử đơn hàng, Dashboard.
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
  - [x] `components/pos/ProductGrid.tsx`: Hiển thị lưới món ăn responsive (3-4 cột trên Tablet/Desktop), Skeleton loading state và Empty state khi không có món.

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
- [ ] **Task 7.1: Màn Hình Lịch Sử Đơn Hàng (`app/(dashboard)/orders/page.tsx`)**
  - [ ] Bảng danh sách tất cả các đơn hàng: Mã đơn (Order Code), Số gọi / Thẻ rung, Thời gian, Nhân viên, Loại đơn, Tổng tiền, Phương thức thanh toán, Trạng thái (`pending`, `preparing`, `ready`, `completed`, `cancelled`).
  - [ ] Bộ lọc đơn hàng theo: Khoảng thời gian (Hôm nay, Tuần này, Tháng này), Trạng thái phục vụ, Phương thức thanh toán.
  - [ ] Ô tìm kiếm theo Mã đơn hàng, Số thẻ rung hoặc Tên nhân viên.

- [ ] **Task 7.2: Modal Chi Tiết Đơn Hàng (Order Detail Drawer)**
  - [ ] `components/orders/OrderDetailModal.tsx`: Hiển thị danh sách từng món, size, topping, ghi chú, thông tin thanh toán, tiền thừa.
  - [ ] Nút Hủy đơn (dành cho Admin) kèm lý do hủy.
  - [ ] Nút In lại hóa đơn.

- [ ] **Task 7.3: Màn Hình Dashboard Admin (`app/(dashboard)/page.tsx`)**
  - [ ] **Các thẻ chỉ số chính (KPI Cards):**
    - [ ] Doanh thu hôm nay (kèm % so với hôm qua).
    - [ ] Tổng số đơn hàng hôm nay.
    - [ ] Giá trị trung bình/đơn hàng (Doanh thu / Số đơn).
    - [ ] Số đơn đang chờ pha chế trong hàng đợi (In-Queue).
  - [ ] **Bảng Món Bán Chạy (Top Sellers Table):** Top 5 món có số lượng gọi nhiều nhất trong ngày.
  - [ ] **Biểu đồ Doanh thu (Revenue Chart):** Biểu đồ cột/đường doanh thu theo khung giờ trong ngày hoặc theo ngày trong tuần.

---

## Phase 8: Kiểm Thử, Tối Ưu UX, State & Nghiệm Thu
- [ ] **Task 8.1: Kiểm Tra Trạng Thái UX Feedback (Loading, Empty, Error)**
  - [ ] Skeleton loader xuất hiện mượt mà khi fetch dữ liệu.
  - [ ] Empty state trực quan khi chưa chọn món hoặc hàng đợi pha chế đang trống.
  - [ ] Toast & Audio notification thông báo đơn mới hoặc đổi trạng thái pha chế.

- [ ] **Task 8.2: Kiểm Thử Responsive & Thao Tác Cảm Ứng (Touchscreen UI)**
  - [ ] Thử nghiệm giao diện trên kích thước màn hình Tablet (1024x768) và Desktop (1920x1080).
  - [ ] Tất cả các button, tab, card món ăn và nút chuyển trạng thái pha chế có chiều cao tối thiểu 44px, dễ bấm bằng ngón tay.

- [ ] **Task 8.3: Kiểm Tra Dữ Liệu Thực & Xóa Dữ Liệu Thử Nghiệm**
  - [ ] Kiểm tra toàn bộ luồng tạo đơn -> thanh toán -> điều phối pha chế KDS -> gọi nhận nước -> báo cáo doanh thu chạy 100% dữ liệu thực trên Supabase.
  - [ ] Kiểm thử build production `npm run build` đảm bảo không có lỗi TypeScript hay Linting.
