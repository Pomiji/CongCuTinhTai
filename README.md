# Công cụ tính tải SCC8000A

Trang web tĩnh, không cần cài đặt: mở `index.html` bằng trình duyệt là dùng được, kể cả khi không có mạng (chỉ mất font chữ đẹp).

## Các file
- `index.html` – giao diện và CSS. Mục 1 Tra tải (kèm sơ đồ tầm với), mục 2 Tổng tải treo.
- `app.js` – toàn bộ logic: tra tải và tổng tải treo (khối lượng móc theo catalogue SCC8000A).
- `data.js` – dữ liệu load chart SCC8000A (2.290 bảng, 385.677 ô) đọc từ PDF bản đầy đủ 2.464 trang.

## Cấu trúc dữ liệu (`window.LC`)
Mỗi phần tử là 1 bảng tải:
- `c` cấu hình (H, HDB, HJDB_7, LJDB…)
- `r` superlift radius, `w` superlift counterweight, `b` boom, `j` jib, `a` góc cần–jib, `g` góc cần (chuỗi rỗng = không dùng)
- `k` thông số làm cột: `boom` / `jib` / `slc`
- `h` giá trị các cột, `p` trang PDF (trang in = trang PDF − 3)
- `R` danh sách bán kính, `V[cột][dòng]` sức nâng (t), `null` = ô trống
- `S[cột]` chỉ số dòng có dấu `*`

## Quy tắc tra (không được đổi khi sửa code)
- Làm tròn bán kính LÊN mốc kế tiếp là mặc định; nội suy chỉ theo bán kính.
- Boom, jib, góc, superlift radius phải trùng đúng bảng.
- Superlift counterweight nằm giữa 2 mức → dùng mức thấp hơn; ngoài dải → không có bảng/cột.
- R ngoài [Rmin, Rmax] của cột → NGOÀI BẢNG TẢI.

## Gợi ý việc làm tiếp trong Antigravity
- Nút "In phiếu tính" đã có ở mục 1.

## Online và offline
- Link: https://pomiji.github.io/CongCuTinhTai/ (GitHub Pages, tự cập nhật 1–2 phút sau mỗi lần push).
- `sw.js` + `manifest.json`: dùng được khi mất mạng sau lần mở đầu có mạng; trên điện thoại chọn "Thêm vào Màn hình chính".
- Quy tắc cho AI (tự commit + push sau mỗi lần sửa): xem `AGENTS.md`.
