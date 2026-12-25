# Giáng sinh 3D tặng người thương

6 cảnh nối tiếp: Hộp quà → Đường hầm ánh sao → Quả cầu tuyết → Cây thông & dải ảnh kỷ niệm → Lá thư bên nến → Tên ghép từ sao, pháo hoa và vé hẹn.

## Cá nhân hoá (3 bước)
1. `src/config.js` — tên, lời dẫn, ghi chú ảnh, lá thư, vé hẹn.
2. `src/photos/` — bỏ ảnh jpg/png/webp (nên 6–16 ảnh, cạnh dài ≤ 1600px; ảnh HEIC của iPhone phải đổi sang JPG).
3. `src/music/` — (tuỳ chọn) 1 file mp3. Không có thì web tự chơi nhạc hộp.

## Chạy
    npm install
    npm run dev        # mở địa chỉ hiện ra; thêm ?scene=4 để xem riêng một cảnh
    npm run build      # ra thư mục dist/ để đưa lên host tĩnh HTTPS

Camera (điều khiển bằng tay) chỉ hoạt động trên HTTPS hoặc localhost, và tải mô hình nhận diện từ CDN.
Ảnh đã đưa lên host công khai thì ai có link cũng xem được.
# Merry-Christmas
