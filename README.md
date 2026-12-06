# NaviLearn Frontend

NaviLearn là ứng dụng web hỗ trợ sinh viên quản lý môn học, lập lộ trình ôn tập, lưu tài liệu cá nhân và theo dõi tiến độ. Quản trị viên quản lý nội dung học, tài khoản và quy tắc hệ thống.

- [Bản demo trên Vercel](https://navilearn.vercel.app/)
- [Mã nguồn backend và hướng dẫn cấu hình MongoDB](https://github.com/thaole-udud24/Backend_Navilearn)

## Chạy trên máy

Yêu cầu Node.js 22 và npm. Dùng Node.js từ 22.3 nếu chạy cả backend. Khởi động backend trước theo hướng dẫn ở repo backend. Mặc định API chạy tại `http://localhost:5000/api/v1`.

```powershell
git clone https://github.com/thaole-udud24/Frontend_Navilearn.git
cd Frontend_Navilearn
Copy-Item .env.example .env
npm install
npm run dev
```

Trên macOS hoặc Linux, dùng `cp .env.example .env` ở bước sao chép. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay cho `npm`.

Mở [http://localhost:5173](http://localhost:5173). Nếu thay đổi cổng FE, cập nhật `CORS_ORIGIN` của backend theo địa chỉ mới. Sau khi sửa `.env`, khởi động lại Vite.

| Biến môi trường | Cách cấu hình |
| --- | --- |
| `VITE_API_BASE_URL` | URL gốc của API, gồm `/api/v1`. Ví dụ local là `http://localhost:5000/api/v1`. |
| `VITE_GOOGLE_CLIENT_ID` | Tùy chọn. Dùng cùng OAuth Client ID với `GOOGLE_CLIENT_ID` ở backend. Thêm origin của FE vào **Authorized JavaScript origins**. |

Các biến `VITE_*` được đưa vào bản build dành cho trình duyệt. Đặt thông tin kết nối MongoDB, JWT secret và khóa dịch vụ ở backend. Git chỉ lưu [.env.example](.env.example) làm mẫu cấu hình.

## Màn hình để demo

| Màn hình | Đường dẫn | Nội dung |
| --- | --- | --- |
| Giới thiệu | `/` | Giới thiệu sản phẩm và vào trang xác thực. |
| Đăng nhập và đăng ký | `/login` | Đăng nhập, đăng ký, xác minh OTP và đặt lại mật khẩu. |
| Trang chủ sinh viên | `/student` | Xem tiến độ và tiếp tục học. |
| Môn học của tôi | `/student/courses` | Quản lý môn học đã tham gia hoặc tự tạo. |
| Lộ trình và mục tiêu | `/student/planner` | Thiết lập mục tiêu, quản lý lịch học và các buổi học. |
| Bản đồ tri thức | `/student/knowledge-map` | Xem quan hệ tiên quyết và chỉnh cây kiến thức cá nhân. |
| Tài liệu của tôi | `/student/my-documents` | Tải lên, lọc, chỉnh sửa và quản lý phiên bản tài liệu. |
| Luyện tập và thi thử | `/student/practice`, `/student/assessment` | Làm bài và xem kết quả. |
| Ngân hàng câu hỏi | `/admin/questions` | Admin thêm, sửa, xóa và lọc câu hỏi. |
| Quy tắc nghiệp vụ | `/admin/business-rule-items` | Admin quản lý quy tắc và xem lịch sử thay đổi. |

Với cơ sở dữ liệu local mới, có thể tạo tài khoản admin và dữ liệu mẫu theo README backend. Đăng nhập bằng tài khoản sinh viên để demo phần học tập và bằng tài khoản admin để demo phần quản trị.

## Phân công theo chức năng

Mỗi dòng ghi một chức năng có luồng thêm, sửa và xóa để thành viên trình bày từ màn hình đến API và dữ liệu. Các liên kết dẫn tới commit tiêu biểu của thành viên ở cả hai repo.

| Thành viên | Chức năng CRUD | Frontend | Backend và MongoDB |
| --- | --- | --- | --- |
| Thảo (`thaole-udud24`, phụ trách repo và phát hành) | Ngân hàng câu hỏi | Form thêm/sửa, thao tác xóa, bộ lọc ở `/admin/questions`. [Commit FE](https://github.com/thaole-udud24/Frontend_Navilearn/commit/ea3b44d) | API `/question-bank-items`, kiểm tra dữ liệu câu hỏi trắc nghiệm và tự luận, lưu `QuestionItem`. [Commit BE](https://github.com/thaole-udud24/Backend_Navilearn/commit/a342e19) |
| Minh (`Minhdt-ptit25`) | Tài liệu cá nhân | Tải lên, xem, sửa thông tin và gỡ tài liệu ở `/student/my-documents`. [Commit FE](https://github.com/thaole-udud24/Frontend_Navilearn/commit/710a919) | API `/student-documents`, kiểm tra quyền theo tài khoản và môn, lưu `StudentDocumentItem`. [Commit BE](https://github.com/thaole-udud24/Backend_Navilearn/commit/f352ca2) |
| Diện (`ToanDien2007`) | Buổi học trong lộ trình | Thêm buổi, đổi trạng thái, hủy và xóa buổi ở `/student/planner`. [Commit FE](https://github.com/thaole-udud24/Frontend_Navilearn/commit/2c8390f) | API `/planning-items/:id/sessions`, kiểm tra vòng đời và trùng lịch. Buổi học được lưu trong `PlanningItem.sessions`. [Commit BE](https://github.com/thaole-udud24/Backend_Navilearn/commit/72f5312) |
| Vũ Huy (`taco29`) | Quy tắc nghiệp vụ | Form tạo/sửa, thao tác xóa và lịch sử ở `/admin/business-rule-items`. [Commit FE](https://github.com/thaole-udud24/Frontend_Navilearn/commit/f9bf773) | API `/business-rule-items`, kiểm tra giá trị và lưu lịch sử của `BusinessRule`. [Commit BE](https://github.com/thaole-udud24/Backend_Navilearn/commit/0b72f28) |

Các phần đóng góp liên quan gồm thư viện bài học và lộ trình mẫu (Thảo), xác thực và phân quyền, bản đồ kiến thức cá nhân, phân tích tài liệu (Minh), lập kế hoạch và điều chỉnh lịch học (Diện), báo cáo học tập và cấu hình AI (Vũ Huy).

## Kiến trúc FE

- **React, TypeScript, Vite và React Router** cho các trang và điều hướng theo vai trò. [Khai báo route](src/routes/index.tsx)
- **AuthContext và Zustand** quản lý thông tin người dùng, khôi phục phiên khi tải lại trang và bảo vệ route. Axios gắn access token vào request API. [AuthContext](src/contexts/AuthContext.tsx) · [Zustand store](src/hooks/useAuth.ts) · [Axios](src/utils/request.ts)
- **TanStack Query** quản lý tải, cache và làm mới dữ liệu API. **React Hook Form và Zod** quản lý form và kiểm tra dữ liệu nhập. [Form đăng nhập](src/pages/auth/LoginForm.tsx)
- **Tailwind CSS và Radix UI** cho bố cục responsive và các thành phần giao diện. **TanStack Table**, **Recharts** và **React Flow** cho bảng, biểu đồ và sơ đồ. [Component dùng chung](src/components)

## Lệnh kiểm tra và build

| Lệnh | Mục đích |
| --- | --- |
| `npm run dev` | Chạy Vite ở chế độ phát triển. |
| `npm run lint` | Kiểm tra mã nguồn bằng ESLint. |
| `npm test` | Chạy kiểm thử Vitest. |
| `npm run build` | Kiểm tra TypeScript và build vào `dist/`. |
| `npm run preview` | Xem trước bản đã build trên máy. |
| `npm run format` | Định dạng code bằng Prettier. |

## Phát hành và Git

Vercel dùng preset Vite, lệnh `npm run build` và thư mục đầu ra `dist/`. Đặt `VITE_API_BASE_URL` trỏ đến API Railway trong biến môi trường của project. Quy tắc trong [vercel.json](vercel.json) cho phép mở trực tiếp các route của React Router.

Nhóm chia commit theo chức năng và mở PR vào `development`. Nhánh `main` dùng để phát hành. CI chạy lint, test, build và quét secret. [GitHub Actions](.github/workflows/ci.yml)
