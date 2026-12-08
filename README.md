# Catlight Christmas

Hoạt cảnh ASCII dài 44 giây về chú mèo trắng đeo nơ đỏ và dây đèn Giáng sinh. Cảnh, chuyển động, tuyết và ánh sáng đều được dựng bằng code.

## Nhúng riêng khung chiếu

Đặt thư mục `src/` lên máy chủ tĩnh có hỗ trợ ES modules và giữ cấu trúc thư mục. Ví dụ dưới đây dùng đường dẫn cùng website. Nếu nhúng từ website khác, thay `src` của iframe bằng URL HTTPS đầy đủ của trang khung chiếu trên máy chủ đó.

```html
<iframe
  src="/src/player/embed.html"
  title="Catlight Christmas"
  allow="autoplay"
  style="display:block;width:100%;aspect-ratio:16/9;border:0"
></iframe>
```

Đổi `16/9` thành `9/16` cho khung dọc. Dùng `embed.html?muted=1` để khởi động im lặng. Trình duyệt có thể yêu cầu nhấp trong khung để mở tiếng. Sau khi chọn khung, nhấn **M** để đổi trạng thái âm thanh hoặc **Space** để tạm dừng/phát. Khi thiết bị bật giảm chuyển động, khung dừng tại giây 15.

Khung dùng chung engine, timeline và âm thanh với trình điều khiển. Các tệp riêng cho giao diện và xuất video gồm `index.html`, `studio.js`, `studio.css` và `export.js`. Trang nhúng chỉ tải các module cần để chiếu cảnh.

## Chạy

Cần Node.js 22 trở lên và trình duyệt có WebGL2. Dự án dùng JavaScript ES modules, GLSL ES 3.00, Canvas 2D cho atlas ký tự và MediaRecorder cho video. Dự án không có gói phụ thuộc.

```sh
npm start
```

Mở [trình phát tại cổng 4173](http://127.0.0.1:4173). Để đổi cổng, sao chép `.env.example` thành `.env` và chạy `node --env-file=.env server.js`.

- **Cinematic** ẩn toàn bộ điều khiển. Nhấn **C**, **Esc** hoặc nhấp đúp vào cảnh để thoát.
- **Developer** mở FPS, frame time, số glyph đang được vẽ, ước lượng hạt, độ phân giải và lưới. Chỉnh tốc độ, mật độ, Bloom và các lớp cảnh tại đây.
- **Space** phát hoặc tạm dừng. **R** phát lại. **D** mở Developer. **F** chuyển toàn màn hình.
- Trình phát tự bật âm thanh khi mở trang. Nếu trình duyệt chặn tự phát, nhấp vào cảnh để nghe từ vị trí hiện tại. Nhấn **♪** hoặc **M** để bật/tắt tiếng và **R** để phát lại.
- Khi tia chạm ngôi sao trên cây thông, bản phối **Jingle Bells** bắt đầu với chuông, dây gảy và lục lạc tổng hợp.
- **Xuất video** ghi vòng lặp ở tốc độ gốc với các lớp, mật độ và Bloom đã chọn. Có hai khổ 1080 × 1920 và 1920 × 1080. Trình duyệt chọn MP4 nếu có codec tương thích, sau đó thử WebM. Tốc độ ghi đặt mục tiêu 60 FPS và phụ thuộc thiết bị. Giữ tab ở tiền cảnh trong lúc ghi.

## Thiết kế theo tham chiếu

Ảnh tham chiếu cho thấy một nhân vật chiếm phần lớn nửa dưới, má tròn và tai nhọn, lông sáng dày ký tự trên nền đen. Nơ đỏ giúp tách đầu khỏi thân, còn đường dây cong và ánh xanh, vàng, đỏ tạo thể tích ở phần ngực. Cửa sổ xanh lạnh phía sau tương phản với thông và sao vàng. Mật độ ở hậu cảnh được hạ để giữ mắt và mõm làm điểm nhìn. Mắt xanh có phản chiếu ô cửa và hướng nhìn thay đổi theo cảnh. TikTok không truy cập được khi triển khai, nên thứ tự chuyển động dựa trên mô tả và ảnh chụp.

| Thời gian | Diễn biến |
| --- | --- |
| 0–3,4 giây | Sao băng chạm tai mèo, rồi một vệt sáng vẽ dọc theo mép ngoài. |
| 3,4–5,6 giây | Lông và nơ hiện dần vào trong khi mèo vẫn nhắm mắt. |
| 5,6–7,8 giây | Mèo hé hai mí lệch nhịp, rừ rừ, ngẩng đầu nhìn theo đốm sáng rồi chớp nhanh. Đốm sáng rời tai và bung thành nhiều tia. |
| 7,8–14 giây | Các tia vẽ cửa sổ, cây thông và quà. Dây đèn trên mèo bật theo dải. |
| Khoảng 15,6 giây | Mèo ngẩng đầu, tim bật lên và chữ **mew!** hiện theo tiếng kêu tổng hợp. |
| 18–23 giây | Mèo vươn chân chạm quả châu. Quả châu lóe sáng, tỏa tia rồi đung đưa. |
| 23–28 giây | Tuyết rơi xuống mũi. Mèo hít vào rồi hắt xì, chữ **Hắt xì!** bật lên. |
| 29–44 giây | Mèo cuộn đuôi, lim dim ngủ rồi tan thành bụi sao. Bụi sao tụ lại thành **MERRY CHRISTMAS** trước vòng lặp mới. |

## Kiến trúc

Tổ chức theo tính năng. Player điều phối Canvas, timeline và export. Engine nhận tham số cảnh và giữ tài nguyên WebGL. Thay các hàm cảnh trong `src/scene` để dựng một bố cục mới.

- `src/scene/character.js` tạo hình bằng SDF, với đường Bézier cho đuôi. `motion.js` nội suy nhịp thở, mí mắt, tai, ria và tư thế từ thời gian.
- `src/scene/intro.js` vẽ sao băng theo Bézier và chạy vệt sáng trên biên SDF trước khi tô lông.
- `src/scene/room-reveal.js` dẫn từng tia từ vụ bung sáng đến một phần hậu cảnh. `score.js` tổng hợp chuông, tiếng lướt và nhạc nền stereo theo chung các mốc của cảnh.
- `src/scene/environment.js` dựng cửa sổ, thông và quà. `lighting.js` tính màu đèn, phản quang và phát sáng. `particles.js` sinh các trường tuyết và hạt trôi bằng tọa độ cố định.
- `src/engine` lấy mẫu vật liệu một lần mỗi ô, chọn glyph theo độ chói từ atlas rồi vẽ cả lưới bằng GPU instancing. Vị trí ô và độ lệch chọn glyph được giữ ổn định giữa các frame. Pass cuối cộng quầng sáng quanh các nguồn phát xạ.
- `src/player/timeline.js` đồng bộ các lớp theo giây. `export.js` dùng cùng engine trên Canvas riêng để ghi video sạch ở kích thước đích.

## Kiểm tra

```sh
npm test
node tests/browser-smoke.js
```

Smoke test cần Chrome, mặc định tìm tại thư mục cài đặt chuẩn trên Windows. Đặt `CHROME_PATH` nếu Chrome ở nơi khác. Đặt `FRAME_DIR` để chọn nơi lưu PNG, `CATLIGHT_VIDEO=1` để kiểm tra video dọc và ngang, hoặc `CATLIGHT_GPU=1` để đo với GPU. Khi không bật tùy chọn GPU, smoke test dùng SwiftShader để tương thích môi trường headless.
