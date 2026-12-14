# Quy tắc cho AI khi làm việc trong dự án này

Dự án: công cụ tính tải cẩu SANY SCC8000A, chạy online tại https://pomiji.github.io/CongCuTinhTai/ (GitHub Pages, kho Pomiji/CongCuTinhTai, nhánh main).

## Bắt buộc sau MỖI lần sửa file
1. Mở index.html kiểm tra không lỗi (nếu có thể).
2. `git add -A`
3. `git commit -m "<mô tả ngắn thay đổi bằng tiếng Việt không dấu>"`
4. `git push origin main`
5. Báo lại cho người dùng: đã push, link sẽ cập nhật sau 1–2 phút.
Không cần hỏi lại người dùng có muốn push hay không — người dùng đã yêu cầu luôn tự commit và push.

## Không được làm
- Không sửa `data.js` (dữ liệu load chart đã kiểm tra 385.677 ô) trừ khi người dùng yêu cầu rõ.
- Không đổi logic tra tải trong `app.js` (hàm resolve, capAt): làm tròn bán kính LÊN, chỉ nội suy theo bán kính, SL CWT giữa 2 mức lấy mức thấp hơn.
- Không dùng `git push --force`, không đổi cấu hình git toàn cục (--global).

## Chế độ offline
- `sw.js` lưu toàn bộ file để dùng khi mất mạng. Khi THÊM file mới cần dùng offline (ví dụ hình mới), thêm đường dẫn vào mảng CORE trong `sw.js` và tăng số phiên bản `CACHE` (cctt-v1 → cctt-v2…).
