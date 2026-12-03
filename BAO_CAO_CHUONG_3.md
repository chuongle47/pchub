# CHƯƠNG 3: PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ LINH KIỆN PC & TƯ VẤN CẤU HÌNH AI (PCHUB)

> Tài liệu được tổng hợp trực tiếp từ mã nguồn thực tế của dự án **PCHub** (`pchub-next` v0.1.0), cơ sở dữ liệu **Supabase Postgres**, hệ thống **PCHub AI** (`Gemini API` Function Calling + bộ kiểm tra tương thích xác định `compatibility.ts`) và hạ tầng triển khai **Vercel**.

---

## 3.1. Khảo sát hiện trạng và xác định yêu cầu

### 3.1.1. Khảo sát hiện trạng
Thị trường bán lẻ linh kiện máy tính và lắp ráp PC theo yêu cầu (Custom PC Build) tại Việt Nam có đặc thù kỹ thuật phức tạp hơn các ngành bán lẻ thông thường:
- **Tính ràng buộc kỹ thuật cao:** Người mua khó tự ghép các linh kiện (`CPU`, `Mainboard`, `RAM`, `GPU`, `SSD/HDD`, `PSU`, `Case`, `Tản nhiệt`) vì dễ sai chuẩn Socket (`LGA1700` vs `AM5` vs `AM4`), chuẩn RAM (`DDR4` vs `DDR5`, tránh nhầm RAM laptop `SO-DIMM` hoặc RAM máy chủ `ECC`), ngàm tản nhiệt (`supported_sockets`), chuẩn bo mạch chủ (`ATX`/`Micro-ATX`) so với vỏ Case, công suất nguồn (TDP đỉnh + khoảng dự phòng), hoặc kích thước vật lý (chiều dài GPU, chiều cao tản khí / radiator AIO).
- **Quy trình thanh toán & dữ liệu phân mảnh:** Trước khi chuẩn hóa về một nền tảng hợp nhất, hệ thống còn tồn tại dữ liệu API bên ngoài cũ không đồng bộ, thiếu cổng thanh toán trực tuyến VNPay và thiếu đồng bộ tức thời giữa kho sản phẩm, bài viết tin tức, khuyến mãi và cổng quản trị.
- **Khối lượng danh mục lớn:** Kho dữ liệu thực tế quản lý **2.461 sản phẩm/linh kiện** đang kinh doanh thuộc **11 nhóm danh mục** chuyên biệt (`CPU`, `Mainboard`, `RAM`, `GPU`, `SSD/HDD`, `PSU`, `Case`, `Tản nhiệt`, `Màn hình`, `Bàn phím & Chuột`, `Tai nghe & Audio`) kèm hàng chục thương hiệu phần cứng.

### 3.1.2. Xác định yêu cầu hệ thống

#### a) Yêu cầu chức năng (Functional Requirements)
1. **Phân hệ Khách hàng (Storefront):**
   - Duyệt danh mục, tìm kiếm nhanh, lọc theo hãng/giá/thông số kỹ thuật (`specs` JSONB) và so sánh nhiều sản phẩm cạnh nhau (`/so-sanh`).
   - **Xây dựng cấu hình PC & Kiểm tra tương thích (`/build-pc`, `/xay-dung-pc`, `/kiem-tra-tuong-thich`):** Chọn từng linh kiện theo 8 nhóm chính (`CPU`, `Mainboard`, `RAM`, `VGA`, `SSD/HDD`, `Nguồn PSU`, `Vỏ Case`, `Tản nhiệt`) + thiết bị ngoại vi, tự động kiểm tra tương thích Socket/DDR/Nguồn/Kích thước, ước lượng công suất Wattage, xuất báo giá (`/bao-gia-pc`) và thêm toàn bộ cấu hình vào giỏ hàng.
   - **Tư vấn cấu hình AI (`PCHub AI` — `/api/ai/chat` & `AIChatWidget`):** Chatbot kỹ sư tư vấn linh kiện theo ngân sách và nhu cầu (*Gaming eSports/AAA*, *Đồ họa 2D/3D Render*, *Dựng phim 4K*, *Phân tích dữ liệu/NAS*, *Lập trình/AI Local*, *Văn phòng*), theo dõi ngữ cảnh hội thoại nhiều lượt (`<USER_STATE>`), tự động đồng bộ cấu hình đang chọn (`<CURRENT_BUILD>`), sử dụng 3 công cụ (`search_products`, `check_build`, `get_product`) và nút **Áp Dụng Cấu Hình Này Vào PC Builder →** thông qua khối hành động `pchub-action`.
   - **Khuyến mãi & Săn Deal (`/khuyen-mai`):** Hiển thị Hero Bento các chương trình ưu đãi, lọc theo nhóm (*Sale Hot Hôm Nay*, *Dịp Lễ & Sự Kiện*, *Giảm Sâu Theo %*, *Mua 1 Tặng 1*), sao chép mã giảm giá, xem Flash Sale và sản phẩm giảm sâu.
   - **Bài viết & Tin công nghệ (`/blog`, `/blog/[slug]`):** Đọc bài đánh giá phần cứng, hướng dẫn chọn linh kiện, tổng hợp cấu hình theo tầm giá được xuất bản trực tiếp từ Supabase.
   - **Cộng đồng Build PC (`/community`):** Chia sẻ cấu hình máy, tương tác thích/bình luận và kiểm duyệt nội dung.
   - **Giỏ hàng, Đặt hàng, Thanh toán VNPay & Ví điện tử (`/gio-hang`, `/thanh-toan`, `/thanh-toan/vnpay`, `/tai-khoan`):** Hỗ trợ thanh toán COD, Chuyển khoản ngân hàng (VietQR) và **Cổng thanh toán VNPay** (ký chữ ký `HMAC-SHA512`, xác thực `vnpay/return` và `vnpay/ipn`), áp dụng Voucher, quản lý hồ sơ, địa chỉ, theo dõi đơn hàng và ví điện tử thành viên.
   - **Xác thực người dùng:** Đăng ký (Họ tên, Email, Số điện thoại 10 số VN, Ngày sinh và xác minh Captcha/reCAPTCHA), Đăng nhập Email/Mật khẩu, Đăng nhập nhanh qua **Google OAuth** (`/auth/callback`) và Đăng xuất an toàn (đã loại bỏ luồng Facebook).
2. **Phân hệ Quản trị (Admin Panel `/admin`):**
   - **Tổng quan (`/admin`):** Theo dõi KPI doanh thu, đơn hàng trong ngày, tỷ lệ chuyển đổi, phiên AI Chat, biểu đồ doanh thu, Top 5 sản phẩm bán chạy, đơn hàng gần đây và cảnh báo tồn kho sắp hết.
   - **Quản lý danh mục cốt lõi:** CRUD đầy đủ Sản phẩm (`/admin/products`), Danh mục (`/admin/categories` — thêm/sửa/xóa + icon/hình ảnh), Thương hiệu (`/admin/brands` — thêm/sửa/xóa + logo hãng), Quy tắc tương thích phần cứng (`/admin/compat-rules`), Đánh giá (`/admin/reviews`).
   - **Vận hành đơn hàng & Báo giá:** Duyệt/cập nhật trạng thái đơn hàng theo vòng đời (`pending` → `confirmed` → `processing` → `shipping` → `completed`/`cancelled`), đối soát trạng thái thanh toán VNPay, quản lý yêu cầu báo giá PC (`/admin/quotes`), vùng vận chuyển (`/admin/shipping`), liên hệ khách hàng (`/admin/contacts`).
   - **Marketing & Nội dung:** Thêm/sửa/xóa Chương trình Khuyến mãi & Banner (`/admin/promotions`), Chiến dịch Flash Sale (`/admin/flash-sales`), Mã giảm giá Coupon (`/admin/coupons`), Bài viết/Tin tức (`/admin/posts` đồng bộ tức thì với trang chủ và `/blog`).
   - **Hệ thống & Kiểm soát:** Cấu hình AI Advisor (`/admin/ai-advisor`), Cài đặt hệ thống (`/admin/settings`), Nhật ký kiểm toán Audit Log (`/admin/audit-logs`) và Tìm kiếm nhanh `Ctrl + K` (`AdminQuickSearch`).

#### b) Yêu cầu phi chức năng (Non-Functional Requirements)
- **Bảo mật & Phân quyền (RBAC + RLS):** Tách biệt phiên quản trị (`pchub_admin_session`) và phiên khách hàng (`Supabase Auth` JWT + `pchub-user`), phân quyền theo 5 vai trò (`admin`, `manager`, `editor`, `support`, `customer`), bảo vệ chống spam đăng nhập (rate limit), chống bot khi đăng ký (HMAC Captcha / Google reCAPTCHA) và xác thực toàn vẹn giao dịch VNPay bằng `HMAC-SHA512`.
- **Độ chính xác kỹ thuật & Kiểm thử:** Mọi kết luận tương thích phần cứng đều được tính toán xác định bởi module `src/lib/compatibility.ts` (không để AI suy đoán tự do), đảm bảo 0 lỗi Socket/DDR/SO-DIMM/PSU/Case/Cooler trước khi đưa vào PC Builder.
- **Hiệu năng & SEO:** Kết xuất phía máy chủ (SSR / Server Components) trên Next.js 16.3.2 với Turbopack, chỉ mục GIN trên cột `specs` JSONB để lọc thông số kỹ thuật tốc độ cao, tối ưu hóa metadata SEO.
- **Tính sẵn sàng & Khả năng mở rộng:** Triển khai Serverless trên Vercel kết hợp Supabase Postgres quản trị đám mây, có bộ tối ưu ngân sách cục bộ (`getSmartLocalAdvisorReply`) bảo đảm tư vấn chính xác từ kho thật ngay cả khi Gemini API vượt hạn mức hoặc chưa cấu hình API key.

---

## 3.2. Phân tích chức năng hệ thống

### 3.2.1. Phân rã nhóm tác nhân (Actors)
| Tác nhân | Vai trò (`user_role`) | Quyền hạn chính |
| :--- | :--- | :--- |
| **Khách vãng lai** | Chưa đăng nhập | Xem sản phẩm, tìm kiếm, so sánh, dùng công cụ Build PC & AI Advisor, đọc `/blog`, xem trang khuyến mãi, gửi form liên hệ/báo giá, đăng ký tài khoản. |
| **Khách hàng** | `customer` | Toàn bộ quyền khách vãng lai + đặt hàng (COD / VietQR / VNPay), dùng voucher, quản lý hồ sơ/Avatar/địa chỉ, theo dõi/hủy đơn hàng, yêu thích sản phẩm, đăng cấu hình cộng đồng. |
| **Nhân viên hỗ trợ** | `support` | Xem & xử lý đơn hàng, trả lời liên hệ/tư vấn báo giá, hỗ trợ đánh giá. |
| **Biên tập viên** | `editor` | Quản lý bài viết/tin tức (`/admin/posts`), kiểm duyệt nội dung cộng đồng. |
| **Quản lý** | `manager` | Quản lý sản phẩm, danh mục, thương hiệu, khuyến mãi, Flash Sale, Coupon, đơn hàng và quy tắc tương thích. |
| **Quản trị viên** | `admin` | Toàn quyền hệ thống, cấu hình AI Advisor, cài đặt hệ thống, quản trị nhân sự và xem Nhật ký kiểm toán (`audit_logs`). |

### 3.2.2. Đặc tả các luồng nghiệp vụ trọng tâm

1. **Luồng Xác thực & Bảo mật tài khoản:**
   - **Đăng ký (`/register` → `POST /api/auth/register`):** Người dùng nhập Họ tên, Email, Số điện thoại, Ngày sinh, Mật khẩu và hoàn thành xác minh Captcha (`GET /api/auth/captcha`). Server xác thực chữ ký HMAC-SHA256 hoặc Google reCAPTCHA → gọi `supabaseAdmin.auth.admin.createUser` → đồng bộ bảng `profiles` → tự động đăng nhập và chuyển về `/tai-khoan`.
   - **Đăng nhập (`/login`):** Hỗ trợ đăng nhập Email/Mật khẩu qua `supabase.auth.signInWithPassword` hoặc **Google OAuth** qua `/auth/callback` (trao đổi PKCE code lấy session và đồng bộ `profiles`).
   - **Đăng xuất (`POST /api/auth/logout`):** Gọi `supabase.auth.signOut()` ở cả Client & Server để hủy JWT session, xóa sạch cookie và `localStorage`, sau đó chuyển hướng về `/login`.

2. **Luồng Tư vấn PCHub AI & Nạp cấu hình sang PC Builder:**
   - Khi khách nhắn tin trên `AIChatWidget`, Client gửi kèm lịch sử 8 lượt gần nhất và cấu hình hiện tại trên `useBuilderStore`.
   - API `/api/ai/chat` tải toàn bộ linh kiện còn hàng từ Supabase, xây dựng `<USER_STATE>`, `<CURRENT_BUILD>`, kiểm tra `<COMPAT_REPORT>` ban đầu và lọc trước danh mục tương thích (`filterCatalogForCurrentBuild`).
   - Hệ thống gọi Gemini API với 3 công cụ (`search_products`, `check_build`, `get_product`) hoặc bộ tối ưu ngân sách đa lượt (`getSmartLocalAdvisorReply`), chỉ chốt cấu hình khi `checkBuild()` trả về 0 lỗi (khớp Socket, DDR4/DDR5, desktop DIMM, ngàm tản nhiệt, kích thước Case, công suất PSU khuyến nghị).
   - Câu trả lời trả về kèm thẻ `pchub-action` chứa danh sách ID thật để nút **Áp Dụng Cấu Hình Này Vào PC Builder →** nạp toàn bộ linh kiện cùng đầy đủ `specs`, `socket`, `ramType`, `wattage` vào `/build-pc`.

3. **Luồng Mua hàng & Thanh toán VNPay:**
   - Khách thêm sản phẩm lẻ hoặc cả bộ PC từ `/build-pc` vào giỏ hàng (`useCartStore`).
   - Tại `/thanh-toan` (`POST /api/orders/create`), kiểm tra mã giảm giá (`POST /api/vouchers/validate`), tính phí vận chuyển theo `shipping_zones`, tạo bản ghi `orders`, `order_items` (lưu snapshot giá tại thời điểm mua) và `order_status_history`.
   - Nếu chọn **VNPay**, hệ thống gọi `POST /api/payment/vnpay/create` để tạo URL thanh toán có chữ ký `HMAC-SHA512`; khi khách thanh toán xong, `vnpay/return` và `vnpay/ipn` xác thực chữ ký bảo mật và cập nhật `payment_status = 'paid'`.

4. **Luồng Quản trị Danh mục, Thương hiệu & Bài viết (`Server Actions`):**
   - Toàn bộ action quản trị (`src/lib/actions/*.ts`) sử dụng `createAdminClient()` (`SUPABASE_SERVICE_ROLE_KEY`) sau lớp Middleware kiểm tra phiên admin, hỗ trợ CRUD Danh mục, Thương hiệu (kèm logo), Sản phẩm, Khuyến mãi, Flash Sale và Bài viết (`/admin/posts`), đồng thời gọi `revalidatePath` để cập nhật tức thì ra Storefront.

---

## 3.3. Thiết kế cơ sở dữ liệu

Hệ thống sử dụng cơ sở dữ liệu quan hệ **PostgreSQL (Supabase)** kết hợp cột bán cấu trúc **JSONB** cho thông số kỹ thuật phần cứng (`specs`) và cấu hình động, được quản lý qua các migration trong `supabase/migrations/`.

### 3.3.1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1-1 (on_auth_user_created)"
    CATEGORIES ||--o{ PRODUCTS : "chứa"
    BRANDS ||--o{ PRODUCTS : "sản xuất"
    PRODUCTS ||--o{ FLASH_SALE_ITEMS : "tham gia"
    FLASH_SALES ||--o{ FLASH_SALE_ITEMS : "gồm"
    PRODUCTS ||--o{ ORDER_ITEMS : "chi tiết"
    ORDERS ||--o{ ORDER_ITEMS : "chứa"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "lưu vết"
    AUTH_USERS ||--o{ ORDERS : "đặt"
    QUOTES ||--o{ QUOTE_ITEMS : "chi tiết"
    PRODUCTS ||--o{ QUOTE_ITEMS : "được báo giá"
    PRODUCTS ||--o{ REVIEWS : "được đánh giá"
    AUTH_USERS ||--o{ WISHLISTS : "yêu thích"
    PRODUCTS ||--o{ WISHLISTS : "trong"
    AUTH_USERS ||--o{ COMMUNITY_BUILDS : "chia sẻ"
    PROFILES ||--o{ POSTS : "viết bài"
    AUTH_USERS ||--o{ AUDIT_LOGS : "thực hiện"
```

### 3.3.2. Mô tả chi tiết các bảng dữ liệu chính

| Nhóm | Tên bảng | Khóa chính & Liên kết chính | Mô tả dữ liệu lưu trữ |
| :--- | :--- | :--- | :--- |
| **Người dùng & Phân quyền** | `profiles` | `id` (UUID → `auth.users.id`) | `email`, `full_name`, `phone`, `avatar_url`, `role` (`user_role` ENUM: `admin`, `manager`, `editor`, `support`, `customer`). |
| **Danh mục & Sản phẩm** | `categories` | `id` (UUID), `slug` (UNIQUE) | `name`, `icon`, `image_url`, `sort_order`, `is_active`. |
| | `brands` | `id` (UUID), `slug` (UNIQUE) | `name`, `logo_url`, `is_active`. |
| | `products` | `id` (UUID), `brand_id`, `category_id` | `name`, `slug`, `sku`, `price`, `sale_price`, `stock`, `warranty_months`, `images` (`TEXT[]`), `specs` (`JSONB` có GIN index), `is_hot`, `is_active`. |
| | `compat_rules` | `id` (UUID) | Quy tắc tương thích phần cứng (`rule_type`, `source_category`, `target_category`, `config` JSONB) cho Build PC & AI. |
| **Khuyến mãi & Giảm giá** | `flash_sales` | `id` (UUID) | Chiến dịch giờ vàng: `name`, `banner_url`, `starts_at`, `ends_at`, `is_active`. |
| | `flash_sale_items` | `id` (UUID), `sale_id`, `product_id` | Giá sale theo chiến dịch: `sale_price`, `quantity_limit`, `sold` (ràng buộc `sold <= quantity_limit`). |
| | `coupons` | `id` (UUID), `code` (UNIQUE) | Mã giảm giá: `type` (`percent`/`fixed`), `value`, `min_order`, `max_discount`, `max_uses`, `used_count`, `expires_at`. |
| **Đơn hàng & Thanh toán** | `orders` | `id` (UUID), `code` (UNIQUE), `user_id` | Thông tin khách, `shipping_address` (`JSONB`), `subtotal`, `shipping_fee`, `discount`, `total`, `payment_method` (`cod`/`vietqr`/`vnpay`), `payment_status`, `status`. |
| | `order_items` | `id` (UUID), `order_id`, `product_id` | Dữ liệu snapshot đơn hàng (`name_snapshot`, `sku_snapshot`, `price_snapshot`, `quantity`). |
| | `order_status_history` | `id` (UUID), `order_id`, `changed_by` | Lịch sử chuyển trạng thái đơn hàng kèm ghi chú. |
| | `shipping_zones` | `id` (UUID) | Vùng giao hàng (`name`, `provinces` `TEXT[]`, `fee`, `free_from`). |
| **Báo giá & CSKH** | `quotes` & `quote_items` | `id` (UUID), `quote_id`, `product_id` | Yêu cầu báo giá PC (`code`, `customer_name`, `phone`, `status`, `total`). |
| | `contacts` | `id` (UUID) | Tin nhắn liên hệ hỗ trợ từ khách hàng (`name`, `phone`, `email`, `message`, `status`). |
| | `reviews` | `id` (UUID), `product_id`, `user_id` | Đánh giá 1–5 sao, nội dung, trạng thái duyệt (`pending`/`approved`/`hidden`), phản hồi. |
| | `wishlists` | `(user_id, product_id)` | Danh sách sản phẩm yêu thích của từng thành viên. |
| **Nội dung, Cộng đồng & AI** | `posts` | `id` (UUID), `slug`, `author_id` | Bài viết tin tức/đánh giá/hướng dẫn/tổng hợp (`type`: `review`/`guide`/`roundup`, `status`, SEO title/description). |
| | `community_builds` | `id` (UUID), `user_id` | Cấu hình PC do cộng đồng chia sẻ (`items` JSONB, `total_price`, `status`, `likes_count`). |
| | `ai_settings` & `ai_conversations` | `id`, `session_id` | Cấu hình system prompt/model Gemini cho AI Advisor và lịch sử hội thoại. |
| **Cấu hình & Kiểm toán** | `settings` | `key` (TEXT PK) | Lưu cấu hình động JSONB (`general`, `seo`, `promotions_campaigns`, ...). |
| | `audit_logs` | `id` (UUID), `actor_id` | Ghi nhận mọi thao tác quản trị (`action`, `entity`, `entity_id`, `diff` JSONB, `ip_address`). |

### 3.3.3. Thiết kế bảo mật dữ liệu (Row-Level Security & Triggers)
- **Trigger tự đồng bộ tài khoản (`handle_new_user`):** Tự động chèn/cập nhật bản ghi vào `public.profiles` mỗi khi có người dùng mới đăng ký hoặc đăng nhập Google OAuth trong `auth.users`.
- **Hàm kiểm tra quyền (`SECURITY DEFINER`):** `get_my_role()`, `has_role(...)`, `is_staff()` để đánh giá chính sách RLS trên tất cả 24 bảng.
- **Chính sách tách biệt quyền truy cập:**
  - Người dùng thường chỉ đọc các sản phẩm/danh mục/bài viết/khuyến mãi đang `is_active = true` / `published`, chỉ xem/cập nhật đơn hàng và hồ sơ thuộc về `auth.uid()`.
  - Tác vụ quản trị (Admin Server Actions) chạy qua `createAdminClient()` sử dụng `SUPABASE_SERVICE_ROLE_KEY` phía máy chủ sau khi đã kiểm tra phiên làm việc ở `src/middleware.ts`.

---

## 3.4. Thiết kế kiến trúc hệ thống

Hệ thống được thiết kế theo mô hình **Full-Stack Next.js App Router (Monorepo Web Application)** kết hợp **Backend-as-a-Service (Supabase)**, **Cổng thanh toán VNPay** và **AI Micro-integration (Gemini + Compatibility Engine)**.

### 3.4.1. Ngăn xếp công nghệ (Tech Stack)
- **Frontend & SSR Framework:** `Next.js 16.3.2` (App Router, Turbopack), `React 19.2.8`, `TypeScript 5`.
- **Giao diện & Styling:** `Tailwind CSS v4` (`@tailwindcss/postcss`), `lucide-react` (bộ icon vector), `Inter` & Monospace typography.
- **Quản lý trạng thái Client:** `Zustand 5` (`useCartStore`, `useAuthStore`, `useWishlistStore`, `useCompareStore`, `useBuilderStore` lưu bền vững qua `persist`).
- **Backend & Validation:** Next.js Route Handlers (`/api/*`), Next.js Server Actions (`src/lib/actions/*.ts`), `Zod 4` kiểm tra dữ liệu đầu vào, `crypto` HMAC-SHA256 cho Captcha và HMAC-SHA512 cho VNPay.
- **Cơ sở dữ liệu & Xác thực:** `Supabase Postgres` (`@supabase/ssr`, `@supabase/supabase-js`, `pg`), `Supabase Auth` (Email/Password + Google OAuth PKCE), `Supabase Storage`.
- **Trí tuệ nhân tạo & Tương thích:** `Gemini API` (`src/lib/gemini.ts` với 3 tool `search_products`, `check_build`, `get_product`), bộ kiểm tra tương thích xác định (`src/lib/compatibility.ts`), phân tích ngữ nghĩa tiếng Việt (`src/lib/ai-query-parser.ts`) và bộ chuẩn cấu hình (`src/lib/buildPresets.ts`).
- **Hạ tầng triển khai:** `Vercel` (Production Serverless Functions + Edge Middleware + Global CDN).

### 3.4.2. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart TD
    User["Khách hàng / Quản trị viên (Browser)"] --> EdgeMW["Next.js Middleware (src/middleware.ts)\nKiểm tra pchub_admin_session & Supabase JWT"]

    EdgeMW --> Storefront["Storefront Pages (SSR & Client)\n/, /khuyen-mai, /build-pc, /blog, /san-pham, /tai-khoan"]
    EdgeMW --> AdminUI["Admin Panel Pages\n/admin, /admin/products, /admin/categories, /admin/brands, /admin/posts"]

    Storefront --> Zustand["Zustand Stores\nCart, Builder, Auth, Wishlist, Compare"]
    Storefront --> APIRoutes["Route Handlers (/api/*)\n/api/products, /api/orders, /api/payment/vnpay/*, /api/posts"]
    Storefront --> AIModule["AI Advisor & Compatibility Engine\n/api/ai/chat & compatibility.ts"]

    AdminUI --> ServerActions["Server Actions (src/lib/actions/*)\nadmin-products, admin-categories, admin-brands, admin-orders..."]

    AIModule --> GeminiAPI["Google Gemini API (Tools)\n(Fallback: Local Budget & Compat Optimizer)"]
    APIRoutes --> VNPay["Cổng thanh toán VNPay\n(HMAC-SHA512 Return & IPN)"]
    APIRoutes --> SupabaseAuth["Supabase Auth & Storage\n(Email/Pass, Google OAuth, Upload ảnh)"]
    ServerActions --> AdminClient["Supabase Admin Client\n(SUPABASE_SERVICE_ROLE_KEY)"]
    APIRoutes --> Postgres[("Supabase PostgreSQL\n24 bảng + RLS + GIN Index")]
    AdminClient --> Postgres
```

### 3.4.3. Tổ chức thư mục mã nguồn
- `src/app/`: Định tuyến App Router gồm các nhóm Storefront (`/`, `/san-pham/[slug]`, `/danh-muc/[slug]`, `/khuyen-mai`, `/build-pc`, `/blog`, `/tai-khoan/*`), Xác thực (`/login`, `/register`, `/auth/callback`), Thanh toán (`/thanh-toan/vnpay`), Quản trị (`/admin/*`) và REST API (`/api/*`).
- `src/components/`: Phân tách rõ theo domain nghiệp vụ: `admin/` (bảng dữ liệu, sản phẩm, danh mục, thương hiệu, bài viết, Flash Sale, biểu đồ doanh thu, QuickSearch), `builder/` (`ComponentSelectorModal`, `CompatibilityReportModal`), `promotions/`, `shop/` (`ProductCard`), `account/`, `home/` (`BlogSection`), `layout/` (`AIChatWidget`, `Header`).
- `src/lib/`: Chứa tầng nghiệp vụ dùng chung: khách hàng Supabase (`client.ts`, `server.ts`, `admin.ts`, `middleware.ts`), Server Actions (`actions/*`), xử lý AI & tương thích (`compatibility.ts`, `gemini.ts`, `ai-query-parser.ts`, `buildPresets.ts`), thanh toán VNPay (`vnpay.ts`), bảo mật (`captcha.ts`, `permissions.ts`) và state toàn cục (`store.ts`).

---

## 3.5. Thiết kế giao diện

Giao diện hệ thống được thiết kế nhất quán theo phong cách **Stitch Design System** với hệ thống biến CSS tập trung tại `src/app/globals.css`, hỗ trợ hiển thị đáp ứng (Responsive) trên Desktop, Tablet và Mobile.

### 3.5.1. Hệ thống màu sắc & Typography (Design Tokens)
- **Font chữ thống nhất:** `Inter` (hỗ trợ đầy đủ tiếng Việt) cho văn bản/tiêu đề và font `monospace` (`ui-monospace`, `SFMono-Regular`) cho mã đơn hàng, mã SKU, mã Coupon và phím tắt (`Ctrl K`).
- **Bảng màu chuẩn:**
  - **Nền tổng thể (Page Background):** Xám xanh dịu `#F4F6FB` / `#F8FAFC`, tạo độ tương phản rõ cho các thẻ nội dung trắng `#FFFFFF`.
  - **Thanh bên Quản trị (Admin Sidebar):** Navy đậm `#0F172A`, bề mặt thẻ phụ `#1E293B`, mục đang chọn nổi bật xanh dương `#1D4ED8`.
  - **Màu nhấn & Trạng thái (Semantic Colors):**
    - Chính (`Primary`): Xanh dương công nghệ `#1D4ED8` / `#2563EB`.
    - Thành công (`Success`): Xanh lá `#15803D` trên nền `#DCFCE7`.
    - Cảnh báo / Chờ duyệt (`Warning`): Vàng hổ phách `#78350F` trên nền `#FEF3C7`.
    - Khuyến mãi / Lỗi (`Danger/Hot`): Đỏ `#DC2626` / `#BA1A1A`.
    - AI Advisor (`Tertiary`): Tím `#5700C0` trên nền `#EDE9FE`.
- **Quy chuẩn bo góc & Phân lớp CSS:** Các thẻ và control sử dụng bo góc vừa phải sắc nét (`--radius-sm: 4px`, `--radius-md: 6px`, `--radius-lg: 8px`, `--radius-xl: 10px`). Toàn bộ CSS reset được đặt trong `@layer base` để đảm bảo tương thích tuyệt đối với các lớp tiện ích của Tailwind CSS v4.

### 3.5.2. Thiết kế chi tiết các màn hình tiêu biểu

1. **Giao diện Trang chủ, Bài viết & Thẻ sản phẩm (`ProductCard`):**
   - Header cố định (`position: sticky`) gồm thanh tìm kiếm linh kiện, menu danh mục thả xuống, nút Build PC, Báo giá, Góc Build PC, Khuyến mãi, nút Tư vấn AI và giỏ hàng.
   - Khu vực **Bài viết & Tin công nghệ (`BlogSection`)** hiển thị 3 bài mới nhất từ `/api/posts` kèm nhãn chuyên mục (*Đánh giá*, *Hướng dẫn*, *Tổng hợp*), liên kết trực tiếp tới trang chi tiết `/blog/[slug]` và `/blog`.
   - Thẻ sản phẩm tái sử dụng đồng nhất (`src/components/shop/ProductCard.tsx`) trên cả Trang chủ, Danh mục, Tìm kiếm và Khuyến mãi: gồm huy hiệu giảm giá `SALE -XX%`, nút Tim yêu thích, nhãn thương hiệu chuẩn hóa, giá bán/giá gốc gạch ngang, nút `+ So sánh`, nút `Thêm giỏ hàng` và `Mua ngay`.

2. **Giao diện Trợ lý PCHub AI (`AIChatWidget`) & Trang Build PC (`/build-pc`):**
   - Khung chat gọn gàng hiển thị dải cấu hình đang chọn từ `/build-pc`, bảng linh kiện 3 cột (*Loại | Sản phẩm | Giá*), thanh trạng thái tương thích xác nhận từ `checkBuild()`, thẻ sản phẩm kèm nút `+ Giỏ` và nút **Áp Dụng Cấu Hình Này Vào PC Builder →** nạp nguyên bộ tương thích 100% sang `/build-pc`.
   - Trang `/build-pc` hiển thị 8 nhóm linh kiện PC + ngoại vi, bộ lọc tương thích thời gian thực trong `ComponentSelectorModal`, thanh kiểm tra Socket/RAM/Nguồn và báo cáo phân tích chi tiết từ AI.

3. **Giao diện Trang Khuyến mãi (`/khuyen-mai`) & Thanh toán VNPay (`/thanh-toan`):**
   - Bố cục **Hero Bento Grid** chia tỷ lệ 6–6 kết hợp bộ lọc ưu đãi và Popup chi tiết mã coupon + sản phẩm khuyến mãi.
   - Trang `/thanh-toan` cho phép chọn phương thức **VNPay** với chuyển hướng cổng thanh toán an toàn và hiển thị biên lai xác nhận kết quả giao dịch tại `/thanh-toan/vnpay`.

4. **Giao diện Đăng nhập Khách hàng (`/login`, `/register`) & Quản trị (`/admin/login`):**
   - Trang Khách hàng dùng thẻ căn giữa (`max-width: 460px`), hỗ trợ Đăng nhập Email/Mật khẩu, **Google OAuth**, và trang Đăng ký có tạo mật khẩu mạnh + reCAPTCHA.
   - Trang `/admin/login` dùng bố cục 2 cột cân xứng giới thiệu trung tâm điều hành `PCHub ADMIN PRO` và form đăng nhập quản trị.

5. **Giao diện Bảng điều khiển Quản trị (`/admin` & các phân hệ con):**
   - **Khung cố định (Sticky Sidebar + Top Header):** Menu bên trái cố định, Header tích hợp tìm kiếm nhanh `Ctrl + K` (`AdminQuickSearch`), hỗ trợ CRUD đầy đủ Danh mục, Thương hiệu (hình ảnh logo hiển thị ngay trên bảng), Sản phẩm, Khuyến mãi, Flash Sale (chọn ảnh trực tiếp từ máy tính), Đơn hàng và Bài viết.
