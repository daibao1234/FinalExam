# TÀI LIỆU PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

**Đề tài:** Contract Desk – Hệ thống quản lý hợp đồng (Chủ đề 03)  
**Mô hình:** Một sinh viên – Một hệ thống – Hai nền tảng (Website quản trị & Ứng dụng di động React Native Android)  
**Kiến trúc:** Backend RESTful API tập trung (NodeJS + Express) & MongoDB Atlas Cloud

---

## Thông tin thực hiện

| Hạng mục | Nội dung |
|---|---|
| Họ và tên sinh viên | `[Điền họ tên sinh viên]` |
| MSSV | `[Điền MSSV]` |
| Lớp | `[Điền lớp]` |
| Môn học | Bài Kết Thúc Môn (KTM): NodeJS Web & Lập trình di động Android |
| Giảng viên bộ môn | `[Điền tên giảng viên]` |
| Phiên bản tài liệu | v1.1 – Cập nhật chuẩn nộp bài KTM |

---

## 1. Tổng quan đề tài & Bài toán nghiệp vụ

### 1.1. Bối cảnh và vấn đề
Trong các doanh nghiệp cung cấp dịch vụ hoặc thương mại B2B, hồ sơ hợp đồng thường bị phân tán qua email, file rời rạc và bảng tính cá nhân. Điều này dẫn tới các rủi ro phổ biến:
- Bỏ lỡ mốc gia hạn hợp đồng (`endDate`), gây gián đoạn dịch vụ hoặc thất thu.
- Không kiểm soát rõ phiên bản hợp đồng (`version`) sau mỗi lần điều chỉnh hoặc gia hạn.
- Nhân viên phụ trách, khách hàng và quản trị viên không cùng nhìn thấy một nguồn sự thật duy nhất (Single Source of Truth) về tiến độ bàn giao/nghiệm thu và trạng thái duyệt yêu cầu.
- Gửi trùng lặp nhiều yêu cầu gia hạn/điều chỉnh đồng thời trên cùng một hợp đồng gây xung đột khi phê duyệt.

### 1.2. Mục tiêu đề tài
Xây dựng hệ thống **Contract Desk** giải quyết trọn vẹn vòng đời hợp đồng trên cùng một backend API và cơ sở dữ liệu đám mây **MongoDB Atlas**:
1. **Quản trị tập trung trên Website (`ADMIN`):** Quản lý tài khoản, đối tác, toàn bộ hồ sơ hợp đồng, theo dõi KPI thời hạn trên Dashboard và phê duyệt/từ chối cuối cùng các hợp đồng mới cũng như yêu cầu thay đổi.
2. **Tác nghiệp linh hoạt trên Mobile Android (`STAFF`, `CUSTOMER`):** Xem và lọc hợp đồng theo đúng quyền sở hữu, soạn thảo & trình duyệt hợp đồng (`STAFF`), gửi yêu cầu gia hạn/điều chỉnh/thanh lý, cập nhật và xác nhận tiến độ bàn giao/nghiệm thu.
3. **Đồng bộ hai chiều Web ↔ Mobile:** Trang `/my-contracts` trên Website cho phép `STAFF` và `CUSTOMER` đối chiếu trực tiếp dữ liệu theo thời gian thực với ứng dụng React Native.
4. **Đảm bảo an toàn và trải nghiệm thực tế:** Bảo mật JWT Bearer, kiểm tra RBAC & chống IDOR ở backend, ngăn xung đột dữ liệu ở tầng index MongoDB, lưu nháp form tự động theo từng tài khoản khi đăng xuất/đăng nhập lại.

### 1.3. Phạm vi và giả định dữ liệu
- **Trong phạm vi:** Quản lý tài khoản (`ADMIN`, `STAFF`, `CUSTOMER`), danh mục đối tác (`Partner`), hợp đồng (`Contract`) và vòng đời 6 trạng thái, yêu cầu thay đổi (`ContractRequest`), nhật ký bàn giao (`HandoverLog`), Dashboard KPI, bộ kiểm thử tự động Postman Collection v2.1.
- **Ngoài phạm vi / Dữ liệu nhẹ (chủ đích thiết kế):**
  - Không upload file vật lý (PDF/DOCX/ảnh) lên ổ đĩa server nhằm tránh lỗi mất file khi triển khai trên nền tảng free hosting.
  - Avatar người dùng và đối tác được hiển thị bằng chữ cái đầu (`AvatarInitials`).
  - Nội dung yêu cầu gia hạn/điều chỉnh/thanh lý dùng form văn bản thuần; minh chứng bàn giao dùng chuỗi URL giả lập (có validate `http://` hoặc `https://`).
  - Không tích hợp cổng thanh toán trực tuyến hay chữ ký số phần cứng.

---

## 2. Phân tích yêu cầu chức năng & Phi chức năng

### 2.1. Tác nhân (Actors) & Nguyên tắc phân nền tảng

| Tác nhân | Nền tảng chính | Nền tảng phụ | Quyền hạn cốt lõi |
|---|---|---|---|
| **ADMIN** (Quản trị viên) | Website NodeJS (Pug) | **Bị chặn trên Mobile** (`AdminRestrictedScreen`) | Quản lý người dùng & đối tác; xem toàn bộ hợp đồng & Dashboard; phê duyệt/từ chối hợp đồng mới và yêu cầu gia hạn/điều chỉnh/thanh lý. |
| **STAFF** (Nhân viên phụ trách) | Mobile React Native | Website `/my-contracts` (đối chiếu) | Chỉ xem/thao tác đối tác và hợp đồng được phân công (`assignedStaffId`); tạo/sửa/xóa hợp đồng `DRAFT`; trình duyệt `PENDING_APPROVAL`; gửi yêu cầu `RENEW`/`AMENDMENT`; cập nhật bàn giao (`IN_PROGRESS`/`SUBMITTED`). |
| **CUSTOMER** (Khách hàng/Đối tác) | Mobile React Native | Website `/my-contracts` (đối chiếu) | Chỉ xem hợp đồng đứng tên mình (`customerUserId`); theo dõi `version`, `endDate`, bàn giao; tạo/sửa/xóa yêu cầu `RENEW`/`AMENDMENT`/`TERMINATE` khi còn `PENDING`; xác nhận đã nhận bàn giao (`CONFIRMED_BY_CUSTOMER`). |

### 2.2. Ma trận phân quyền (RBAC Matrix)

| Nghiệp vụ / Tài nguyên | ADMIN | STAFF | CUSTOMER |
|---|---|---|---|
| Đăng nhập / Xem hồ sơ cá nhân (`/api/auth/*`) | Cho phép (Web; Mobile chuyển `AdminRestrictedScreen`) | Cho phép | Cho phép |
| Quản lý tài khoản người dùng (`/api/users`) | Toàn quyền | Không (`403`) | Không (`403`) |
| Danh sách đối tác (`GET /api/partners`) | Tất cả | Chỉ đối tác được phân công | Chỉ đối tác của mình |
| Tạo / Sửa / Xóa đối tác | Toàn quyền (chặn xóa nếu có HĐ: `409`) | Không (`403`) | Không (`403`) |
| Xem danh sách & chi tiết hợp đồng | Tất cả | Chỉ HĐ có `assignedStaffId == me` | Chỉ HĐ có `partner.customerUserId == me` |
| Tạo hợp đồng (`DRAFT`) | Cho phép | Cho phép (đối tác được phân công) | Không (`403`) |
| Sửa / Xóa hợp đồng | Chỉ khi `DRAFT` (xóa HĐ qua `DRAFT`: `409`) | Chỉ HĐ mình phụ trách & đang `DRAFT` | Không (`403`) |
| Trình duyệt hợp đồng (`DRAFT` → `PENDING_APPROVAL`) | Không áp dụng / optional | Chỉ HĐ mình phụ trách | Không (`403`) |
| Phê duyệt / Từ chối hợp đồng (`PENDING_APPROVAL`) | Toàn quyền (Từ chối trả về `DRAFT` kèm lý do) | Không (`403`) | Không (`403`) |
| Tạo yêu cầu (`ContractRequest`) | Không cần (vai trò người duyệt) | `RENEW`, `AMENDMENT` (HĐ mình phụ trách) | `RENEW`, `AMENDMENT`, `TERMINATE` (HĐ của mình) |
| Sửa / Xóa yêu cầu khi còn `PENDING` | Không sửa thay | Chỉ yêu cầu của mình khi `PENDING` | Chỉ yêu cầu của mình khi `PENDING` |
| Phê duyệt / Từ chối yêu cầu | Toàn quyền (Từ chối bắt buộc `reviewNote`) | Không (`403`) | Không (`403`) |
| Tạo / Cập nhật tiến độ bàn giao (`IN_PROGRESS`/`SUBMITTED`) | Cho phép | Chỉ HĐ mình phụ trách | Không (`403`) |
| Xác nhận bàn giao (`CONFIRMED_BY_CUSTOMER`) | Không thay khách hàng | Không (`403`) | Chỉ HĐ của mình khi `SUBMITTED` |
| Dashboard KPI (`/api/dashboard/summary`) | Toàn hệ thống | Phạm vi hợp đồng được phân công | Phạm vi hợp đồng của mình |

### 2.3. Yêu cầu chức năng (Functional Requirements)
- **FR-01 (Xác thực & Phiên):** Đăng nhập bằng email/mật khẩu, băm mật khẩu bằng `bcryptjs`, cấp JWT Bearer; Web lưu `sessionStorage`, Mobile lưu `Expo SecureStore`. Khi API trả `401`, tự động xóa token và quay về trang/màn hình Đăng nhập.
- **FR-02 (Chặn Admin trên Mobile):** Nếu tài khoản có `role === 'ADMIN'` đăng nhập trên ứng dụng React Native, điều hướng ngay sang `AdminRestrictedScreen` kèm thông báo *"Vai trò Quản trị viên không có luồng tác nghiệp trên di động, vui lòng sử dụng Website"* và nút Đăng xuất.
- **FR-03 (Quản lý Người dùng & Đối tác):** Admin tạo/cập nhật/khóa tài khoản, quản lý thông tin đối tác (`taxCode` duy nhất), gán `customerUserId` và `assignedStaffId`. Không cho phép xóa đối tác đã có hợp đồng (`409`).
- **FR-04 (Quản lý Hợp đồng & Vòng đời):** Tìm kiếm, lọc theo trạng thái/đối tác, phân trang; soạn nháp `DRAFT`, trình `PENDING_APPROVAL`, duyệt `ACTIVE` hoặc từ chối về `DRAFT` kèm lý do; tự động tính trạng thái `EXPIRING_SOON` (còn ≤ 30 ngày) và `EXPIRED` (quá `endDate`).
- **FR-05 (Quản lý Yêu cầu thay đổi):** Hỗ trợ `RENEW`, `AMENDMENT`, `TERMINATE`. Mỗi hợp đồng chỉ tồn tại tối đa 01 yêu cầu `PENDING` tại một thời điểm (trả `409` nếu gửi trùng). Khi Admin `APPROVED`:
  - `RENEW`: cập nhật `endDate = proposedEndDate`, tăng `version + 1`, tính lại trạng thái (`ACTIVE`/`EXPIRING_SOON`).
  - `AMENDMENT`: tăng `version + 1`, ghi nhận nội dung điều chỉnh vào lịch sử/tóm tắt điều khoản.
  - `TERMINATE`: chuyển trạng thái hợp đồng sang `TERMINATED`, tăng `version + 1`.
- **FR-06 (Nhật ký Bàn giao/Nghiệm thu):** `STAFF` cập nhật mốc bàn giao (`IN_PROGRESS`, `SUBMITTED`) kèm ghi chú và URL minh chứng; `CUSTOMER` xác nhận `CONFIRMED_BY_CUSTOMER`.
- **FR-07 (Auto-save Form Draft theo tài khoản):** Web (`localStorage`) và Mobile (`AsyncStorage`) tự động lưu dữ liệu form tạo hợp đồng / yêu cầu đang nhập dở gắn với `userId`. Đăng xuất giữa chừng và đăng nhập lại đúng tài khoản sẽ khôi phục nguyên nội dung kèm nút **Xóa nháp tạm**. Khi lưu nháp lên server hoặc gửi thành công, bản nháp cục bộ tự động bị xóa.
- **FR-08 (Yêu thích cục bộ trên Mobile):** Lưu danh sách hợp đồng theo dõi yêu thích bằng `AsyncStorage`, tách biệt theo từng `userId`.

### 2.4. Yêu cầu phi chức năng (Non-Functional Requirements)
- **Bảo mật:** Không bao giờ trả `passwordHash` ra API; không tin `role`/`userId`/`requesterRole` từ client gửi lên; chống IDOR 100% ở backend; cấu hình CORS và biến môi trường `.env` rõ ràng.
- **Độ tin cậy & Nhất quán:** Ràng buộc ở tầng MongoDB (unique index, Unique Partial Index cho `PENDING`), transaction/thứ tự kiểm tra hợp lệ khi duyệt yêu cầu, idempotent cho script `npm run seed`.
- **Trải nghiệm người dùng (UI/UX):** Responsive trên desktop/tablet/mobile; đủ 4 trạng thái `Loading`, `Empty`, `Error` (mất mạng không crash app), và khóa nút submit chống bấm gửi lặp (`isSubmitting`).
- **Khả năng triển khai:** Kết nối trực tiếp MongoDB Atlas qua `MONGODB_URI`, cung cấp endpoint `/health` để kiểm tra sống còn trên hosting HTTPS (Render/Railway).
- **Khả năng kiểm thử:** Bộ Postman Collection v2.1 gồm 27 API + test assertions đạt 100% PASS qua Collection Runner.

---

## 3. Kiến trúc hệ thống & Công nghệ lựa chọn

### 3.1. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart LR
    subgraph Clients["Hai nền tảng Client"]
        WEB["Website Quản trị & Đối chiếu\n(Pug MVC + HTML/CSS/JS)\nToken: sessionStorage\nDraft: localStorage"]
        APP["Mobile App Android\n(React Native - Expo)\nToken: Expo SecureStore\nFavorites & Draft: AsyncStorage"]
    end

    subgraph Backend["Backend Server (NodeJS + Express - HTTPS)"]
        SEC["Auth & RBAC Middleware\nJWT Bearer + Anti-IDOR + Validate"]
        SVC["Controllers & Services\nBusiness Rules & Expiry Sync"]
        ORM["Mongoose Models\nSchema Validation & Partial Index"]
    end

    DB[("MongoDB Atlas\nCloud Database\n5 Collections")]
    PM["Postman Collection v2.1\nAutomated Test Runner"]

    WEB -->|"HTTPS REST API\nAuthorization: Bearer JWT"| SEC
    APP -->|"HTTPS REST API\nAuthorization: Bearer JWT"| SEC
    PM -->|"REST API Tests"| SEC
    SEC --> SVC --> ORM --> DB
```

### 3.2. Công nghệ sử dụng

| Lớp | Công nghệ | Lý do lựa chọn |
|---|---|---|
| Backend Runtime | Node.js + Express.js | Nhẹ, phổ biến, phù hợp yêu cầu môn NodeJS Web, cấu trúc MVC rõ ràng. |
| View Engine (Web) | Pug + HTML5/CSS3/Vanilla JS | Tối giản build pipeline, render layout dùng chung nhanh, kết hợp `fetch` + Bearer JWT thống nhất. |
| Database | MongoDB Atlas + Mongoose | Lưu trữ cloud đồng bộ 24/7 giữa Web deploy HTTPS và APK Android; hỗ trợ Partial Unique Index. |
| Bảo mật & Auth | `bcryptjs`, `jsonwebtoken`, `helmet`, `cors` | Chuẩn hóa băm mật khẩu và xác thực stateless bằng `Authorization: Bearer <token>`. |
| Mobile App | React Native (Expo SDK) + React Navigation | Phát triển nhanh, hỗ trợ `expo-secure-store`, `AsyncStorage`, đóng gói APK qua EAS Build. |
| HTTP Client (Mobile) | Axios | Hỗ trợ request/response interceptor gắn token, bắt lỗi mạng và reset về Login khi gặp `401`. |
| Kiểm thử API | Postman Collection v2.1 / Newman | Chạy kiểm thử tự động nối tiếp qua biến môi trường. |

### 3.3. Kiến trúc xác thực thống nhất trên Web & Mobile
Để tránh duy trì hai cơ chế xác thực song song (Cookie Session cho Web và JWT cho Mobile):
- Các route Pug (`/dashboard`, `/partners`, `/contracts`, `/contracts/:id`, `/requests`, `/my-contracts`) chỉ trả HTML shell giao diện sạch, **không nhúng dữ liệu nghiệp vụ nhạy cảm từ server trước khi xác thực**.
- Script `public/js/api.js` đọc JWT từ `sessionStorage`, tự động gắn `Authorization: Bearer <token>` vào mọi request `/api/*`. Khi không có token hoặc API trả `401`, Web xóa token và chuyển ngay về `/login`.
- Trên Mobile, `authStorage.js` lưu JWT bằng `Expo SecureStore`, Axios interceptor tự gắn header `Authorization: Bearer <token>` và reset navigation về `LoginScreen` khi API trả `401`.

### 3.4. Cấu trúc thư mục Repository chuẩn `FinalExam/`

```text
FinalExam/
├── .gitignore
├── DOC.md                            # Tài liệu phân tích & thiết kế 9 mục
├── README.md                         # Hướng dẫn nộp bài, deploy, APK, tài khoản demo
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js                     # Kết nối DB rồi lắng nghe cổng HTTP
│   └── src/
│       ├── app.js                    # Khởi tạo Express, security middleware, routes, error handler
│       ├── config/                   # db.js, env.js
│       ├── models/                   # User, Partner, Contract, ContractRequest, HandoverLog
│       ├── middleware/               # auth.js, authorize.js, validate.js, errorHandler.js
│       ├── services/                 # contractService, requestService, handoverService, dashboardService
│       ├── controllers/              # auth, user, partner, contract, request, handover, dashboard
│       ├── routes/                   # api/*.js & webRoutes.js
│       ├── seed/                     # seed.js (idempotent)
│       ├── views/                    # layouts/, partials/, 7 trang Pug
│       └── public/                   # css/styles.css, js/api.js, js/draft.js, js/pages/*
├── mobile/
│   ├── app.json
│   ├── eas.json                      # Profile preview xuất file APK Android
│   ├── package.json
│   ├── App.js
│   └── src/
│       ├── config/                   # env.js (EXPO_PUBLIC_API_URL)
│       ├── theme/                    # tokens.js
│       ├── storage/                  # authStorage.js (SecureStore), localStorage.js (AsyncStorage)
│       ├── services/                 # api.js, authService, contractService, requestService, handoverService
│       ├── hooks/                    # useAuth, useDraftAutoSave, useFavorites
│       ├── components/               # ContractCard, StatusBadge, LoadingView, EmptyState, ErrorView, DraftBanner, AvatarInitials
│       ├── navigation/               # RootNavigator.js
│       └── screens/                  # 9 màn hình chức năng + AdminRestrictedScreen
└── postman/
    ├── ContractDesk_Collection.json  # Collection v2.1 (5 thư mục, 27 API + assertions)
    └── ContractDesk_Environment.json # baseUrl & các biến token/ID rỗng
```

### 3.5. Chuẩn Envelope JSON & Mã lỗi HTTP
- **Thành công (200 / 201):**
  ```json
  {
    "data": { ... }
  }
  ```
- **Xóa thành công (`DELETE`):** HTTP `204 No Content` (body rỗng).
- **Lỗi (`400`, `401`, `403`, `404`, `409`, `500`):**
  ```json
  {
    "error": {
      "code": "PENDING_REQUEST_EXISTS",
      "message": "Hợp đồng này đã có một yêu cầu đang chờ duyệt."
    }
  }
  ```

---

## 4. Thiết kế Cơ sở dữ liệu (MongoDB Atlas)

### 4.1. Sơ đồ quan hệ dữ liệu (ERD)

```mermaid
erDiagram
    USERS ||--o{ PARTNERS : "customerUserId"
    USERS ||--o{ PARTNERS : "assignedStaffId"
    PARTNERS ||--o{ CONTRACTS : "partnerId"
    USERS ||--o{ CONTRACTS : "assignedStaffId / createdBy"
    CONTRACTS ||--o{ CONTRACTREQUESTS : "contractId (max 1 PENDING)"
    USERS ||--o{ CONTRACTREQUESTS : "requestedBy / reviewedBy"
    CONTRACTS ||--o{ HANDOVERLOGS : "contractId"
    USERS ||--o{ HANDOVERLOGS : "updatedBy"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash "select:false"
        string role "ADMIN|STAFF|CUSTOMER"
        boolean isActive
        date createdAt
        date updatedAt
    }
    PARTNERS {
        ObjectId _id PK
        string companyName
        string taxCode UK
        string contactPerson
        string phone
        string email
        ObjectId customerUserId FK
        ObjectId assignedStaffId FK
        date createdAt
        date updatedAt
    }
    CONTRACTS {
        ObjectId _id PK
        string contractCode UK
        string title
        ObjectId partnerId FK
        ObjectId assignedStaffId FK
        number version "default 1"
        number value
        date startDate
        date endDate
        string status "6 enum values"
        string termsSummary
        string rejectionReason
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }
    CONTRACTREQUESTS {
        ObjectId _id PK
        ObjectId contractId FK
        ObjectId requestedBy FK
        string requesterRole "STAFF|CUSTOMER"
        string requestType "RENEW|AMENDMENT|TERMINATE"
        date proposedEndDate
        string reason
        string status "PENDING|APPROVED|REJECTED"
        string reviewNote
        ObjectId reviewedBy FK
        date reviewedAt
        date createdAt
        date updatedAt
    }
    HANDOVERLOGS {
        ObjectId _id PK
        ObjectId contractId FK
        ObjectId updatedBy FK
        string milestoneTitle
        string note
        string evidenceUrl
        string status "IN_PROGRESS|SUBMITTED|CONFIRMED_BY_CUSTOMER"
        date createdAt
        date updatedAt
    }
```

### 4.2. Đặc tả chi tiết 5 Collections

#### Collection 1: `users`
| Trường | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `name` | String | required, trim | Họ và tên hiển thị |
| `email` | String | required, unique, lowercase, trim | Email đăng nhập |
| `passwordHash` | String | required, `select: false` | Mật khẩu đã băm bằng `bcryptjs` |
| `role` | String | enum `['ADMIN','STAFF','CUSTOMER']`, required | Vai trò người dùng |
| `isActive` | Boolean | default `true` | Trạng thái hoạt động (Admin khóa/mở) |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Thời gian tạo/cập nhật |

#### Collection 2: `partners`
| Trường | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `companyName` | String | required, trim | Tên doanh nghiệp đối tác |
| `taxCode` | String | required, unique, trim | Mã số thuế |
| `contactPerson` | String | required, trim | Người đại diện liên hệ |
| `phone` | String | required, trim | Số điện thoại liên hệ |
| `email` | String | required, lowercase, trim | Email liên hệ |
| `customerUserId` | ObjectId (ref `User`) | required | Tài khoản `CUSTOMER` đại diện đối tác |
| `assignedStaffId` | ObjectId (ref `User`) | required | Tài khoản `STAFF` phụ trách đối tác |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Thời gian tạo/cập nhật |

#### Collection 3: `contracts`
| Trường | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `contractCode` | String | required, unique, uppercase, trim | Mã hợp đồng (vd: `HD-2026-001`) |
| `title` | String | required, trim | Tên/tiêu đề hợp đồng |
| `partnerId` | ObjectId (ref `Partner`) | required | Đối tác ký kết |
| `assignedStaffId` | ObjectId (ref `User`) | required | Nhân viên phụ trách (lấy từ partner hoặc Admin chỉ định) |
| `version` | Number | default `1`, min `1` | Phiên bản hợp đồng, tự tăng khi duyệt `RENEW`/`AMENDMENT`/`TERMINATE` |
| `value` | Number | required, min `0` | Giá trị hợp đồng (VNĐ) |
| `startDate` | Date | required | Ngày bắt đầu hiệu lực |
| `endDate` | Date | required, `> startDate` | Ngày hết hạn |
| `status` | String | enum `['DRAFT','PENDING_APPROVAL','ACTIVE','EXPIRING_SOON','EXPIRED','TERMINATED']`, default `'DRAFT'` | Trạng thái vòng đời |
| `termsSummary` | String | default `''` | Tóm tắt điều khoản hợp đồng |
| `rejectionReason` | String | default `''` | Lý do Admin từ chối khi đưa về `DRAFT` |
| `createdBy` | ObjectId (ref `User`) | required | Người tạo hợp đồng |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Thời gian tạo/cập nhật |

#### Collection 4: `contractrequests`
| Trường | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `contractId` | ObjectId (ref `Contract`) | required | Hợp đồng liên quan |
| `requestedBy` | ObjectId (ref `User`) | required | Người gửi yêu cầu (lấy từ JWT, không tin client) |
| `requesterRole` | String | enum `['STAFF','CUSTOMER']`, required | Vai trò người gửi (lấy từ JWT) |
| `requestType` | String | enum `['RENEW','AMENDMENT','TERMINATE']`, required | Loại yêu cầu (`STAFF`: `RENEW`/`AMENDMENT`) |
| `proposedEndDate` | Date | required nếu `requestType === 'RENEW'` | Ngày hết hạn đề xuất (`> contract.endDate`) |
| `reason` | String | required, trim | Nội dung/lý do đề nghị bằng văn bản |
| `status` | String | enum `['PENDING','APPROVED','REJECTED']`, default `'PENDING'` | Trạng thái xét duyệt |
| `reviewNote` | String | default `''` | Ghi chú duyệt / lý do từ chối (bắt buộc khi `REJECTED`) |
| `reviewedBy` | ObjectId (ref `User`) | default `null` | Admin xét duyệt |
| `reviewedAt` | Date | default `null` | Thời điểm xét duyệt |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Thời gian tạo/cập nhật |

#### Collection 5: `handoverlogs`
| Trường | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `contractId` | ObjectId (ref `Contract`) | required | Hợp đồng liên quan |
| `updatedBy` | ObjectId (ref `User`) | required | Người tạo/cập nhật mốc bàn giao |
| `milestoneTitle` | String | required, trim | Tên mốc bàn giao/nghiệm thu |
| `note` | String | default `''`, trim | Ghi chú chi tiết |
| `evidenceUrl` | String | optional, validate `http(s)://` | URL minh chứng giả lập |
| `status` | String | enum `['IN_PROGRESS','SUBMITTED','CONFIRMED_BY_CUSTOMER']`, default `'IN_PROGRESS'` | Trạng thái bàn giao |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Thời gian tạo/cập nhật |

### 4.3. Indexes & Ràng buộc chống xung đột
1. **Unique Partial Index trên `contractrequests`:**
   ```js
   contractRequestSchema.index(
     { contractId: 1 },
     {
       unique: true,
       partialFilterExpression: { status: 'PENDING' },
       name: 'unique_pending_request_per_contract',
     }
   );
   ```
   Đảm bảo ở tầng database mỗi hợp đồng chỉ có tối đa 01 yêu cầu `PENDING`. Nếu xảy ra tạo trùng (kể cả gửi song song), MongoDB trả mã lỗi `11000` và `errorHandler` chuyển thành HTTP `409` (`PENDING_REQUEST_EXISTS`).
2. **Bảo vệ xóa tham chiếu:**
   - Xóa `Partner` đã có ít nhất 1 `Contract` → HTTP `409` (`PARTNER_HAS_CONTRACTS`).
   - Xóa `Contract` có `status !== 'DRAFT'` → HTTP `409` (`CONTRACT_NOT_DRAFT`).
3. **Indexes truy vấn hiệu năng:**
   - `contracts`: `{ partnerId: 1, status: 1 }`, `{ assignedStaffId: 1, status: 1 }`, `{ endDate: 1 }`.
   - `contractrequests`: `{ requestedBy: 1, status: 1 }`, `{ status: 1, createdAt: -1 }`.
   - `handoverlogs`: `{ contractId: 1, createdAt: -1 }`.
4. **Đồng bộ trạng thái hết hạn không cần cron job:** Hàm `computeEffectiveStatus(contract)` ở `contractService` kiểm tra khi `status` thuộc `['ACTIVE','EXPIRING_SOON']`: nếu `endDate < now` → `EXPIRED`; nếu còn `<= 30` ngày → `EXPIRING_SOON`; ngược lại `ACTIVE`.

### 4.4. Chiến lược Seed Data (`npm run seed`, Idempotent)
Chạy lặp lại nhiều lần không sinh dữ liệu trùng lặp (`upsert` theo `email`, `taxCode`, `contractCode`). Mật khẩu chung: **`123456`** (hash `bcryptjs` cost 10).

| Loại | Số lượng | Dữ liệu chi tiết |
|---|---|---|
| `users` | 8 | 5 tài khoản demo chính (`admin@contractdesk.vn`, `staff1@contractdesk.vn`, `staff2@contractdesk.vn`, `customer1@partner.vn`, `customer2@partner.vn`) + 3 tài khoản mở rộng (`staff3`, `customer3`, `customer4`) |
| `partners` | 6 | 2 đối tác gốc (**Công ty TNHH Sao Việt**, **Công ty CP Minh Phát**) + 4 đối tác đa ngành (**Logistics Đại Dương**, **Bán lẻ An Khang**, **Y tế Phương Đông**, **Năng lượng Xanh Việt Nam**) |
| `contracts` | 16 | Đủ cả 6 trạng thái (`ACTIVE`, `EXPIRING_SOON`, `PENDING_APPROVAL`, `DRAFT`, `EXPIRED`, `TERMINATED`), giá trị 65 triệu – 1.25 tỷ ₫, trải đều 6 tháng gần nhất |
| `contractrequests` | 8 | 3 `PENDING` trên 3 hợp đồng khác nhau (tuân thủ Unique Partial Index), 3 `APPROVED`, 2 `REJECTED` |
| `handoverlogs` | 10 | Đủ 3 trạng thái `CONFIRMED_BY_CUSTOMER` (4), `SUBMITTED` (3), `IN_PROGRESS` (3) kèm URL minh chứng |

---

## 5. Thiết kế RESTful API & Hợp đồng dữ liệu

Hệ thống cung cấp **27 RESTful API nghiệp vụ** (vượt yêu cầu tối thiểu 19 API) và **1 endpoint `/health`**.

### 5.1. Danh sách API đầy đủ

| # | Method | Endpoint | Quyền | Mô tả & Mã lỗi đặc thù |
|---|---|---|---|---|
| 1 | `POST` | `/api/auth/login` | Public | Trả `{ token, user }` (không trả `passwordHash`). Sai mật khẩu / khóa tài khoản → `401`. |
| 2 | `GET` | `/api/auth/me` | Auth | Thông tin người dùng hiện tại từ DB. |
| 3 | `GET` | `/api/users` | `ADMIN` | Danh sách tài khoản (lọc `role`, `isActive`). |
| 4 | `POST` | `/api/users` | `ADMIN` | Tạo tài khoản (`409` trùng email). |
| 5 | `PATCH` | `/api/users/:id` | `ADMIN` | Cập nhật `name`/`isActive`/`role`. |
| 6 | `GET` | `/api/partners` | Auth (scoped) | Admin: tất cả; Staff: được phân công; Customer: của mình. |
| 7 | `POST` | `/api/partners` | `ADMIN` | Tạo đối tác (`409` trùng `taxCode`). |
| 8 | `PUT` | `/api/partners/:id` | `ADMIN` | Cập nhật thông tin/phân công đối tác. |
| 9 | `DELETE` | `/api/partners/:id` | `ADMIN` | Xóa đối tác (`204`; `409` nếu đã có hợp đồng). |
| 10 | `GET` | `/api/contracts` | Auth (scoped) | Tìm kiếm `q`, lọc `status`, `partnerId`, phân trang `page`/`limit`. |
| 11 | `GET` | `/api/contracts/:id` | Owner/`ADMIN` | Chi tiết hợp đồng + handovers + `pendingRequest` (`403` chống IDOR). |
| 12 | `POST` | `/api/contracts` | `ADMIN`, `STAFF` | Tạo hợp đồng `DRAFT` (Staff chỉ được chọn đối tác mình phụ trách). |
| 13 | `PUT` | `/api/contracts/:id` | `ADMIN`, `STAFF` | Sửa hợp đồng đang `DRAFT` (`409` nếu đã qua `DRAFT`). |
| 14 | `DELETE` | `/api/contracts/:id` | `ADMIN`, `STAFF` | Xóa hợp đồng đang `DRAFT` (`204`; `409` nếu khác `DRAFT`). |
| 15 | `POST` | `/api/contracts/:id/submit` | `STAFF` (assigned) | Chuyển `DRAFT` → `PENDING_APPROVAL`, xóa `rejectionReason`. |
| 16 | `POST` | `/api/contracts/:id/approve` | `ADMIN` | Duyệt `PENDING_APPROVAL` → `ACTIVE` (hoặc `EXPIRING_SOON`). |
| 17 | `POST` | `/api/contracts/:id/reject` | `ADMIN` | Từ chối `PENDING_APPROVAL` → `DRAFT`, bắt buộc `reviewNote`. |
| 18 | `GET` | `/api/requests` | Auth (scoped) | Danh sách yêu cầu (lọc `status`, `requestType`, `contractId`). |
| 19 | `GET` | `/api/requests/:id` | Owner/`ADMIN` | Chi tiết yêu cầu (`403` chống IDOR). |
| 20 | `POST` | `/api/requests` | `STAFF`, `CUSTOMER` | Tạo yêu cầu `PENDING` (`409` nếu đã tồn tại `PENDING` trên HĐ). |
| 21 | `PUT` | `/api/requests/:id` | Requester only | Sửa yêu cầu khi `PENDING` (`409` nếu đã duyệt; `403` nếu không phải người tạo). |
| 22 | `DELETE` | `/api/requests/:id` | Requester only | Xóa yêu cầu khi `PENDING` (`204`; `409` nếu đã duyệt). |
| 23 | `POST` | `/api/requests/:id/review` | `ADMIN` | Duyệt/Từ chối (`decision: APPROVED \| REJECTED`), bắt buộc `reviewNote` khi từ chối. |
| 24 | `GET` | `/api/contracts/:id/handovers` | Owner/`ADMIN` | Danh sách mốc bàn giao của hợp đồng. |
| 25 | `POST` | `/api/contracts/:id/handovers` | `ADMIN`, `STAFF` | Tạo mốc bàn giao (`IN_PROGRESS`/`SUBMITTED`), validate URL. |
| 26 | `PATCH` | `/api/handovers/:id` | Scoped | Staff/Admin sửa tiến độ; Customer xác nhận `CONFIRMED_BY_CUSTOMER`. |
| 27 | `GET` | `/api/dashboard/summary` | Auth (scoped) | KPI tổng quan, phân bổ trạng thái, danh sách sắp hết hạn 30 ngày. |
| + | `GET` | `/health` | Public | Trả `{ "data": { "status": "ok", "db": "connected" } }`. |

### 5.2. Ví dụ Request/Response tiêu biểu
**Tạo yêu cầu gia hạn (`POST /api/requests`):**
```json
// Request
{
  "contractId": "6770a1...",
  "requestType": "RENEW",
  "proposedEndDate": "2027-06-30",
  "reason": "Tiếp tục sử dụng dịch vụ bảo trì năm tiếp theo."
}

// Response 201 Created
{
  "data": {
    "_id": "6770b2...",
    "contractId": "6770a1...",
    "requestedBy": "676fa0...",
    "requesterRole": "CUSTOMER",
    "requestType": "RENEW",
    "proposedEndDate": "2027-06-30T00:00:00.000Z",
    "reason": "Tiếp tục sử dụng dịch vụ bảo trì năm tiếp theo.",
    "status": "PENDING"
  }
}

// Duplicate PENDING Response 409 Conflict
{
  "error": {
    "code": "PENDING_REQUEST_EXISTS",
    "message": "Hợp đồng này đã có một yêu cầu đang chờ duyệt."
  }
}
```

### 5.3. Quy tắc chống IDOR & Anti-Spoofing
- Mọi endpoint ghi dữ liệu **loại bỏ** (whitelist) các trường nhạy cảm do client gửi lên như `role`, `userId`, `requestedBy`, `requesterRole`, `reviewedBy`, `reviewedAt`, `status` (trừ trường `status` hợp lệ theo state transition).
- `auth.js` xác thực JWT và truy vấn lại `User` từ DB (kiểm tra `isActive === true`) để gán `req.user`.
- `ObjectId` sai định dạng trả `400 INVALID_ID`; tồn tại nhưng sai chủ sở hữu trả `403 FORBIDDEN`; không tồn tại trả `404 NOT_FOUND`.

---

## 6. Thiết kế Giao diện Website (Pug MVC) & Mobile (React Native)

### 6.1. Website Quản trị & Đối chiếu (`backend/src/views`)

| Route | Đối tượng chính | Chức năng chính |
|---|---|---|
| `/login` | Tất cả | Đăng nhập, lưu JWT vào `sessionStorage`, điều hướng `ADMIN` → `/dashboard`, `STAFF`/`CUSTOMER` → `/my-contracts`. |
| `/dashboard` | `ADMIN` | 4 thẻ KPI (Tổng HĐ, Chờ duyệt, Sắp hết hạn, Yêu cầu `PENDING`), bảng phân bổ trạng thái, danh sách hợp đồng sắp hết hạn trong 30 ngày. |
| `/partners` | `ADMIN` | CRUD đối tác, gán `STAFF`/`CUSTOMER`, kèm tab quản lý tài khoản người dùng (`/api/users`). |
| `/contracts` | `ADMIN`, `STAFF` | Bảng hợp đồng có tìm kiếm & lọc trạng thái, modal/form Tạo/Sửa hợp đồng tích hợp **auto-save `localStorage`**. |
| `/contracts/:id` | Tất cả (scoped) | Chi tiết hợp đồng, `version`, điều khoản, thanh thao tác theo vai trò (Trình duyệt / Duyệt / Từ chối), lịch sử bàn giao & yêu cầu thay đổi. |
| `/requests` | `ADMIN` | Hàng đợi yêu cầu `PENDING`/`APPROVED`/`REJECTED`, lọc loại/trạng thái, modal Duyệt / Từ chối bắt buộc nhập `reviewNote`. |
| `/my-contracts` | `STAFF`, `CUSTOMER` | Trang đối chiếu dữ liệu hai chiều với App React Native (xem hợp đồng của mình, tạo yêu cầu, xác nhận bàn giao). |

### 6.2. Sơ đồ điều hướng Mobile App (React Native – Expo)

```mermaid
flowchart TD
    BOOT["App Boot\nĐọc token SecureStore"]
    BOOT -->|"Chưa có token / 401"| LOGIN["LoginScreen"]
    BOOT -->|"role === ADMIN"| BLOCK["AdminRestrictedScreen\n+ Nút Đăng xuất"]
    BOOT -->|"role === STAFF / CUSTOMER"| TABS["MainTabs (Bottom Tab)"]

    LOGIN -->|"ADMIN"| BLOCK
    LOGIN -->|"STAFF / CUSTOMER"| TABS
    BLOCK -->|"Đăng xuất (xóa SecureStore)"| LOGIN

    subgraph TABS["MainTabs"]
        HOME["Home / ContractListScreen"]
        REQ["MyRequestsScreen"]
        FAV["FavoritesScreen"]
        PROF["ProfileScreen"]
    end

    HOME --> DETAIL["ContractDetailScreen"]
    HOME -->|"FAB (STAFF)"| CFORM["ContractFormScreen\n(Auto-save AsyncStorage)"]
    DETAIL --> RFORM["RequestFormScreen\n(Auto-save AsyncStorage)"]
    REQ --> RFORM
    FAV --> DETAIL
```

### 6.3. Danh sách Components tái sử dụng (Mobile)
- `ContractCard`: Hiển thị mã HĐ, tiêu đề, tên đối tác (`AvatarInitials`), `StatusBadge`, `endDate`, `version`, nút yêu thích.
- `StatusBadge`: Badge màu chuẩn nhất quán giữa Web và Mobile (`DRAFT` xám, `PENDING_APPROVAL` vàng hổ phách, `ACTIVE` xanh lá, `EXPIRING_SOON` cam, `EXPIRED` đỏ, `TERMINATED` xám đậm).
- `LoadingView`, `EmptyState`, `ErrorView`: Đầy đủ trạng thái UI kèm nút Thử lại khi mất mạng (không crash app).
- `DraftBanner`: Thanh thông báo khôi phục bản nháp tạm kèm nút **Xóa nháp tạm**.
- `AvatarInitials`: Sinh chữ cái đầu + màu nền cố định từ tên (không cần upload ảnh).

### 6.4. Cơ chế Auto-save Form Draft & Yêu thích cục bộ
- **Khóa lưu trữ theo tài khoản:**
  - Nháp hợp đồng: `contractdesk:draft:${userId}:contract:${contractId || 'new'}`
  - Nháp yêu cầu: `contractdesk:draft:${userId}:request:${contractId || 'new'}`
  - Hợp đồng yêu thích (Mobile): `contractdesk:favorites:${userId}`
- **Quy tắc vòng đời:** Tự động lưu debounce `400ms` khi người dùng gõ. Khi đăng xuất **chỉ xóa token** (`SecureStore`/`sessionStorage`), giữ nguyên nháp và yêu thích của `userId`. Tài khoản khác đăng nhập sẽ không thấy dữ liệu của tài khoản trước. Khi lưu nháp lên server hoặc gửi thành công, bản nháp cục bộ tương ứng bị xóa sạch.

---

## 7. Sơ đồ luồng nghiệp vụ trọng tâm

### 7.1. Biểu đồ trạng thái vòng đời hợp đồng

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Staff/Admin soạn nháp
    DRAFT --> PENDING_APPROVAL: Staff trình duyệt
    PENDING_APPROVAL --> DRAFT: Admin từ chối (kèm rejectionReason)
    PENDING_APPROVAL --> ACTIVE: Admin phê duyệt
    ACTIVE --> EXPIRING_SOON: Còn <= 30 ngày
    EXPIRING_SOON --> ACTIVE: Duyệt RENEW (+version, cập nhật endDate)
    EXPIRING_SOON --> EXPIRED: Quá hạn endDate
    ACTIVE --> EXPIRED: Quá hạn endDate
    ACTIVE --> TERMINATED: Duyệt TERMINATE (+version)
    EXPIRING_SOON --> TERMINATED: Duyệt TERMINATE (+version)
```

### 7.2. Sequence: Staff trình hợp đồng → Admin duyệt trên Website

```mermaid
sequenceDiagram
    actor Staff as STAFF (Mobile App)
    participant API as Backend API
    participant DB as MongoDB Atlas
    actor Admin as ADMIN (Website Pug)

    Staff->>API: POST /api/contracts (Bearer JWT)
    API->>DB: Lưu Contract { status: DRAFT }
    DB-->>API: Contract created (201)
    API-->>Staff: { data: contract } + xóa draft AsyncStorage

    Staff->>API: POST /api/contracts/:id/submit
    API->>DB: Check assignedStaffId == me, cập nhật PENDING_APPROVAL
    API-->>Staff: 200 OK { data: contract }

    Admin->>API: GET /api/contracts?status=PENDING_APPROVAL
    API-->>Admin: Danh sách chờ duyệt
    Admin->>API: POST /api/contracts/:id/approve
    API->>DB: Cập nhật status = ACTIVE (hoặc EXPIRING_SOON)
    API-->>Admin: 200 OK { data: contract }

    Staff->>API: GET /api/contracts/:id (Pull-to-refresh)
    API-->>Staff: Trạng thái mới ACTIVE đồng bộ
```

### 7.3. Sequence: Chống tạo trùng yêu cầu `PENDING` (HTTP `409`)

```mermaid
sequenceDiagram
    actor User as STAFF / CUSTOMER
    participant API as Backend API
    participant DB as MongoDB Atlas

    User->>API: POST /api/requests { contractId, RENEW } (Lần 1)
    API->>DB: Insert ContractRequest { status: PENDING }
    DB-->>API: OK (thỏa Unique Partial Index)
    API-->>User: 201 Created { data: request }

    User->>API: POST /api/requests { contractId, AMENDMENT } (Lần 2)
    API->>DB: Insert ContractRequest { status: PENDING }
    DB-->>API: DuplicateKeyError (code 11000)
    API-->>User: 409 Conflict { error: { code: "PENDING_REQUEST_EXISTS", message: "..." } }
```

### 7.4. Sequence: Chặn tài khoản `ADMIN` trên Mobile & Auto-save qua đăng xuất

```mermaid
sequenceDiagram
    actor Admin as ADMIN (Mobile)
    participant App as React Native App
    participant Store as SecureStore
    participant API as Backend API

    Admin->>App: Đăng nhập admin@contractdesk.vn
    App->>API: POST /api/auth/login
    API-->>App: 200 OK { token, user: { role: "ADMIN" } }
    App->>Store: Lưu token tạm phiên
    App-->>Admin: Điều hướng ngay AdminRestrictedScreen
    Note over App: Không gọi bất kỳ API tác nghiệp nào
    Admin->>App: Bấm nút Đăng xuất
    App->>Store: Xóa token SecureStore
    App-->>Admin: Quay về LoginScreen
```

---

## 8. Chiến lược Bảo mật, Kiểm thử & Triển khai

### 8.1. Checklist Bảo mật bắt buộc
- [x] Mật khẩu băm bằng `bcryptjs` (salt rounds 10), `passwordHash` có `select: false` và lọc ở mọi DTO.
- [x] Không commit `.env` lên Git (chỉ commit `.env.example`).
- [x] Kiểm tra `req.user.role` và quyền sở hữu (`assignedStaffId` / `partner.customerUserId` / `requestedBy`) trên server trước mọi thao tác.
- [x] Không tin `role`, `userId`, `requestedBy`, `requesterRole` từ client payload.
- [x] Validate `ObjectId`, định dạng URL minh chứng (`http://` / `https://`), logic `endDate > startDate`, và lý do bắt buộc khi từ chối.
- [x] Bắt lỗi tập trung tại `errorHandler`, không để lộ stack trace ở `NODE_ENV=production`.
- [x] Khóa nút submit phía client (`isSubmitting`) tránh double-submit.

### 8.2. Thiết kế Bộ kiểm thử Postman (`postman/`)
- `ContractDesk_Environment.json`: chứa `baseUrl` và các biến rỗng (`adminToken`, `staff1Token`, `staff2Token`, `customer1Token`, `customer2Token`, `partnerId`, `contractId`, `draftContractId`, `requestId`, `handoverId`).
- `ContractDesk_Collection.json` (v2.1) chia **5 thư mục**, tích hợp sẵn `pm.test(...)` và `pm.environment.set(...)`:
  1. **01 – Auth & Profile:** Login 5 tài khoản demo, `GET /api/auth/me`, CRUD `users` cơ bản.
  2. **02 – Partners & Contracts CRUD:** List/Create/Update/Filter/Submit/Approve/Reject/Delete `DRAFT` (`204`).
  3. **03 – Contract Requests:** List/Create/Update/Delete `PENDING` (`204`)/Review `APPROVED`/`REJECTED` (xác nhận tăng `version`).
  4. **04 – Handover & Dashboard:** Tạo mốc bàn giao, cập nhật, khách hàng xác nhận `CONFIRMED_BY_CUSTOMER`, `GET /api/dashboard/summary`, `/health`.
  5. **05 – Security & Conflict Tests:**
     - `400`: dữ liệu thiếu, `ObjectId` sai, `endDate <= startDate`, URL sai, từ chối thiếu `reviewNote`.
     - `401`: thiếu token / token giả.
     - `403`: `customer1` xem HĐ `customer2`; `staff1` thao tác HĐ `staff2`; `staff`/`customer` gọi API Admin (`/approve`, `/review`, `POST /api/partners`); test anti-spoofing gửi `role: "ADMIN"` trong body.
     - `404`: `ObjectId` hợp lệ nhưng không tồn tại.
     - `409`: gửi trùng yêu cầu `PENDING`, xóa `Partner` có HĐ, xóa `Contract` khác `DRAFT`, sửa/xóa yêu cầu đã duyệt, trùng `email`/`taxCode`/`contractCode`.

### 8.3. Quy trình Triển khai (Deployment Checklist)
1. **MongoDB Atlas:** Tạo cluster M0 miễn phí, tạo database user, cấu hình Network Access (`0.0.0.0/0` cho free host), copy `MONGODB_URI`.
2. **Backend & Website (Render / Railway - HTTPS):** Deploy thư mục `backend/`, cấu hình biến môi trường `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`. Chạy `npm run seed` 1 lần và kiểm tra `GET https://<domain>/health`.
3. **Mobile Android APK (EAS Build):** Đặt `EXPO_PUBLIC_API_URL=https://<domain>`, chạy `eas build --platform android --profile preview` để xuất link tải file `.apk`.
4. **Cập nhật tài liệu:** Dán link HTTPS Website/API, link tải APK và link Video demo vào `README.md`.

---

## 9. Kế hoạch triển khai theo giai đoạn & Kịch bản kiểm thử sản phẩm

### 9.1. Phân rã giai đoạn triển khai

| Giai đoạn | Hạng mục công việc | Đầu ra kiểm chứng |
|---|---|---|
| **Giai đoạn 1** | Thiết lập `.gitignore`, `.env.example`, `DOC.md` (9 mục), `README.md` | Khung nộp bài hoàn chỉnh tại `C:\FinalExam` |
| **Giai đoạn 2** | Backend Express, 5 Mongoose Models (+ Partial Index), Middleware, Services, 27 REST API, `seed.js` | `/health` OK, `npm run seed` chạy 2 lần idempotent |
| **Giai đoạn 3** | Website Pug MVC responsive (Login + 6 trang chức năng), `api.js` Bearer token, `draft.js` auto-save | Luồng Admin & trang đối chiếu `/my-contracts` hoàn chỉnh |
| **Giai đoạn 4** | Postman Collection v2.1 (5 thư mục) + Environment JSON | Collection Runner / Newman PASS 100% |
| **Giai đoạn 5** | Mobile React Native Expo (9 màn hình, SecureStore, AsyncStorage, offline handling, `eas.json`) | `expo export` sạch lỗi, sẵn sàng build APK |
| **Giai đoạn 6** | Deploy MongoDB Atlas + HTTPS Hosting + Build APK + Tổng duyệt demo | Link HTTPS, APK và video demo sẵn sàng nộp |

### 9.2. Kịch bản Demo sản phẩm KTM (6 bước liền mạch)
1. **Cross-platform sync:** `staff1` đăng nhập App Android → tạo hợp đồng `DRAFT` & trình `PENDING_APPROVAL` → `admin` mở Website `/contracts` thấy ngay, bấm **Duyệt** → `staff1` & `customer1` kéo làm mới App thấy `ACTIVE`.
2. **Xử lý xung đột `409`:** `customer1` gửi yêu cầu `RENEW` → thành công `PENDING`; gửi tiếp yêu cầu thứ 2 trên cùng hợp đồng → bị chặn với thông báo lỗi `409`.
3. **Chống IDOR `403`:** Gọi Postman hoặc truy cập chéo `customer1` vào hợp đồng của `customer2` → nhận `403 Forbidden`.
4. **Duyệt yêu cầu & tăng `version`:** `admin` duyệt yêu cầu `RENEW` trên Website `/requests` → hợp đồng tăng `version` (`1 → 2`), cập nhật `endDate` mới, đồng bộ về App và `/my-contracts`.
5. **Chặn `ADMIN` trên Mobile:** Đăng nhập `admin@contractdesk.vn` / `123456` trên App → hiện `AdminRestrictedScreen` → bấm Đăng xuất xóa token `SecureStore`.
6. **Auto-save Form Draft:** Nhập dở form trên App/Web → đăng xuất → đăng nhập tài khoản khác (không thấy nháp) → đăng nhập lại đúng tài khoản cũ → khôi phục nguyên nội dung đang gõ dở.

### 9.3. Rủi ro & Biện pháp giảm thiểu
| Rủi ro | Biện pháp xử lý |
|---|---|
| Free hosting ngủ đông (cold start 30–60s) | Hiển thị trạng thái `LoadingView` rõ ràng, đặt Axios timeout hợp lý (`25s`), mở `/health` làm nóng trước khi demo. |
| Mất file upload trên hosting miễn phí | Thiết kế ngay từ đầu không dùng upload vật lý (chữ cái đầu avatar, text form, URL minh chứng). |
| Lệch dữ liệu giữa Web & Mobile | Dùng chung duy nhất MongoDB Atlas + 1 bộ REST API; không cache dữ liệu nghiệp vụ cứng. |
| Mất mạng khi demo trên Android | Bắt lỗi Axios gọn gàng, hiển thị `ErrorView` kèm nút Thử lại, tuyệt đối không crash app. |
