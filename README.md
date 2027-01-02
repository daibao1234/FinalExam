# Contract Desk – Hệ thống quản lý hợp đồng

**Bài Kết Thúc Môn (KTM)** kết hợp hai học phần (**NodeJS Web** & **Lập trình di động Android**) theo mô hình **"Một sinh viên – Một hệ thống – Hai nền tảng"**: Website quản trị & RESTful API (NodeJS + Express + Pug + PWA + MongoDB Atlas) và Ứng dụng di động Android (React Native – Expo) dùng chung một cơ sở dữ liệu tập trung.

---

## Thông tin sinh viên

| Thông tin | Chi tiết |
|---|---|
| **Họ và tên** | `[Điền họ tên sinh viên]` |
| **Lớp** | `[Điền lớp]` |
| **MSSV** | `[Điền MSSV]` |
| **Môn học** | Bài Kết Thúc Môn (KTM): NodeJS Web & Lập trình di động Android |
| **Giảng viên bộ môn** | `[Điền tên giảng viên]` |

---

## Liên kết nộp bài & Demo

| Hạng mục | Liên kết |
|---|---|
| **GitHub Repository** | [github.com/daibao1234/FinalExam](https://github.com/daibao1234/FinalExam) |
| **Trang giới thiệu (HTTPS)** | [https://contract-desk-rc9f.onrender.com](https://contract-desk-rc9f.onrender.com) |
| **Đăng nhập Website / PWA** | [https://contract-desk-rc9f.onrender.com/login](https://contract-desk-rc9f.onrender.com/login) |
| **Health Check API** | [https://contract-desk-rc9f.onrender.com/health](https://contract-desk-rc9f.onrender.com/health) |
| **Tài liệu phân tích & thiết kế** | [DOC.md](./DOC.md) |

---

## Hình ảnh giao diện

### 1. Trang giới thiệu – Hero & điều hướng nổi
![Trang giới thiệu Contract Desk - Hero](./docs/screenshots/landing-hero.png)

### 2. Mục Giới thiệu về chúng tôi & 3 trụ cột cốt lõi
![Giới thiệu về chúng tôi](./docs/screenshots/landing-about.png)

### 3. Hệ sinh thái tính năng & bộ lọc theo phân hệ
![Hệ sinh thái tính năng](./docs/screenshots/landing-features.png)

### 4. Lưới chi tiết các phân hệ (Web, PWA & Mobile)
![Lưới tính năng Contract Desk](./docs/screenshots/landing-showcase.png)

### 5. Khu vực kêu gọi hành động (CTA) & Footer
![CTA và Footer Contract Desk](./docs/screenshots/landing-footer.png)

> **Tính năng PWA nổi bật:** Nút **Tải App (PWA)** chỉ hiển thị khi mở trên trình duyệt web (chưa cài đặt) và **tự động ẩn hoàn toàn** cùng thanh phân cách ngay sau khi cài đặt hoặc khi mở ứng dụng từ biểu tượng app trên Android / iOS / PC.

---

## Giới thiệu bài toán

**Contract Desk** giúp doanh nghiệp quản lý tập trung đối tác, hợp đồng, phiên bản điều chỉnh (`version`), mốc bàn giao/nghiệm thu (`HandoverLog`) và luồng phê duyệt yêu cầu (`RENEW`, `AMENDMENT`, `TERMINATE`):
- **ADMIN (chỉ thao tác trên Website):** Quản lý tài khoản, đối tác, toàn bộ hợp đồng, Dashboard KPI và phê duyệt cuối cùng. Khi đăng nhập trên ứng dụng di động sẽ được chuyển ngay tới màn hình thông báo chặn `AdminRestrictedScreen`.
- **STAFF (Mobile App & trang đối chiếu Web `/my-contracts`):** Quản lý các đối tác và hợp đồng được phân công, soạn/sửa/xóa `DRAFT`, trình duyệt `PENDING_APPROVAL`, gửi yêu cầu gia hạn/điều chỉnh và cập nhật tiến độ bàn giao.
- **CUSTOMER (Mobile App & trang đối chiếu Web `/my-contracts`):** Theo dõi hợp đồng đứng tên mình, gửi yêu cầu gia hạn/điều chỉnh/thanh lý khi chưa có yêu cầu `PENDING`, xác nhận đã nhận bàn giao (`CONFIRMED_BY_CUSTOMER`).
- **Tự động lưu nháp form theo tài khoản:** Lưu tạm nội dung đang gõ dở trên `AsyncStorage` (Mobile) và `localStorage` (Web) gắn theo `userId` — đăng xuất rồi đăng nhập lại đúng tài khoản vẫn khôi phục nguyên nội dung.

---

## Sơ đồ kiến trúc

```mermaid
flowchart LR
    WEB["Website Quản trị & Đối chiếu\n(Pug + HTML/CSS/JS)\nToken: sessionStorage"]
    APP["Mobile App Android\n(React Native - Expo)\nToken: Expo SecureStore"]
    API["Backend RESTful API\n(NodeJS + Express - HTTPS)\nJWT Bearer + RBAC + Anti-IDOR"]
    DB[("MongoDB Atlas\n5 Collections\nUnique Partial Index")]
    PM["Postman Collection v2.1\n(Automated Test Runner)"]

    WEB -->|"HTTPS JSON"| API
    APP -->|"HTTPS JSON"| API
    PM -->|"REST API Tests"| API
    API --> DB
```

---

## Cấu trúc thư mục

```text
FinalExam/
├── backend/       # NodeJS + Express + MongoDB Atlas + Website Pug (MVC + Landing Page + PWA)
├── mobile/        # Ứng dụng di động React Native (Expo) -> Build APK Android
├── postman/       # Bộ kiểm thử tự động Postman Collection v2.1 + Environment
├── docs/          # Ảnh chụp màn hình giao diện minh họa cho README
├── DOC.md         # Tài liệu phân tích & thiết kế đầy đủ 9 mục
├── README.md      # Hướng dẫn cài đặt, deploy HTTPS, APK & bảng tài khoản demo
└── .gitignore
```

---

## Bảng 5 tài khoản demo (mật khẩu chung: `123456`)

| Email | Mật khẩu | Vai trò (`role`) | Nền tảng sử dụng | Phạm vi dữ liệu mẫu |
|---|---|---|---|---|
| `admin@contractdesk.vn` | `123456` | `ADMIN` | Website (bị chặn trên Mobile) | Toàn bộ người dùng, đối tác, hợp đồng & phê duyệt |
| `staff1@contractdesk.vn` | `123456` | `STAFF` | Mobile App & `/my-contracts` | Phụ trách Đối tác 1 (`Công ty TNHH Sao Việt`) |
| `staff2@contractdesk.vn` | `123456` | `STAFF` | Mobile App & `/my-contracts` | Phụ trách Đối tác 2 (`Công ty CP Minh Phát`) |
| `customer1@partner.vn` | `123456` | `CUSTOMER` | Mobile App & `/my-contracts` | Hợp đồng của Đối tác 1 |
| `customer2@partner.vn` | `123456` | `CUSTOMER` | Mobile App & `/my-contracts` | Hợp đồng của Đối tác 2 |

> **Lưu ý:** Script `npm run seed` được thiết kế idempotent, tạo sẵn 5 tài khoản demo chính ở trên (cùng 3 tài khoản mở rộng `staff3@contractdesk.vn`, `customer3@partner.vn`, `customer4@partner.vn`), 6 đối tác doanh nghiệp, 16 hợp đồng đủ 6 trạng thái (`DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `EXPIRING_SOON`, `EXPIRED`, `TERMINATED`) trải đều 6 tháng gần nhất, 8 yêu cầu thay đổi và 10 mốc bàn giao.

---

## Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường
- Node.js >= 18 LTS & npm
- Tài khoản **MongoDB Atlas** (cluster miễn phí M0)
- Expo CLI / Expo Go (để test nhanh trên điện thoại) và tài khoản Expo (để build APK qua EAS Build)
- Postman hoặc Newman CLI (để chạy bộ kiểm thử tự động)

### 1. Chạy Backend & Website (NodeJS + Pug)
```bash
cd backend
cp .env.example .env
# Mở .env và điền MONGODB_URI (MongoDB Atlas) cùng JWT_SECRET

npm install
npm run seed    # Khởi tạo dữ liệu mẫu idempotent
npm run dev     # Chạy chế độ phát triển (http://localhost:3000)
# hoặc npm start để chạy production
```
- Trang giới thiệu: `http://localhost:3000/`
- Website đăng nhập: `http://localhost:3000/login`
- Kiểm tra kết nối API & DB: `http://localhost:3000/health`

### 2. Chạy Mobile App (React Native – Expo)
```bash
cd mobile
npm install
# Cấu hình EXPO_PUBLIC_API_URL trỏ tới URL HTTPS backend (hoặc IP LAN khi dev local)
npx expo start
```
**Build file APK Android (EAS Build):**
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

### 3. Chạy kiểm thử tự động Postman
1. Mở Postman, import cả 2 file trong thư mục `postman/`:
   - `postman/ContractDesk_Collection.json`
   - `postman/ContractDesk_Environment.json`
2. Chọn environment **ContractDesk Environment** và cập nhật `baseUrl` (`http://localhost:3000` hoặc URL HTTPS deploy).
3. Chạy **Collection Runner** theo đúng thứ tự từ thư mục `01` → `05`.

Hoặc chạy bằng dòng lệnh **Newman**:
```bash
npx newman run postman/ContractDesk_Collection.json \
  -e postman/ContractDesk_Environment.json \
  --env-var "baseUrl=http://localhost:3000"
```

---

## Tài liệu liên quan
- Chi tiết kiến trúc, ERD 5 collections, Unique Partial Index, đặc tả 27 RESTful API, sơ đồ tuần tự và kế hoạch kiểm thử xem tại [DOC.md](./DOC.md).
