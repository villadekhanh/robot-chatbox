# Robot-Chatbox

Biến điện thoại Android cũ thành robot để bàn nói tiếng Việt: trò chuyện, nhắc việc theo dương lịch và âm lịch, danh sách mua sắm, thời tiết, tin tức, đồng hồ. Chỉ là một trang web, không cần cài ứng dụng.

**Dùng thử:** mở https://villadekhanh.github.io/robot-chatbox/ bằng Chrome, chạm biểu tượng cài đặt, nhập khóa Gemini lấy ở aistudio.google.com, bấm Lưu rồi chạm vào mặt robot. Khóa chỉ nằm trong trình duyệt của bạn.

**Hai cách nói chuyện**
- Gemini Live: nói trực tiếp, giọng tự nhiên.
- Tiết kiệm: Chrome nghe, AI trả lời bằng chữ, máy đọc. Dùng được Gemini hoặc dịch vụ nào theo dạng OpenAI; hãng này lỗi thì tự sang hãng kế.

Mở nhạc ra loa, đọc tin, báo ra điện thoại, đồng bộ dữ liệu, tra mạng và giao việc cho bot khác cần một máy chủ riêng, không nằm trong repo này.

**Mã nguồn**
- `index.html`: giao diện và danh sách tệp nạp; `js/`: mã, mỗi chức năng một tệp, không cần bước build.
- Thêm công cụ cho AI: gọi `congCu(...)` trong tệp của chức năng đó, cách dùng ghi ở đầu `js/cong-cu.js`. Công cụ của máy chủ riêng thì robot tự nhận; việc cần người dùng đồng ý do `js/cong-cu-nha.js` lo.
- `dien-thoai.html`: trang điện thoại để thêm, sửa nhắc việc, danh sách, trí nhớ, từ hay nghe nhầm; cần máy chủ riêng để đồng bộ với robot.
- `thu-goi.html`: trang thử gọi tên "Hey Assistant", dùng [VoxRT](https://github.com/VoxRT/voxrt-wake-word-browser).
- `test/`: chạy bằng `node --test test/*.test.mjs`, không gọi mạng thật.

Mỗi bản mới phải tăng `PHIEN_BAN` và các số `?v=` trong `index.html` và `dien-thoai.html`; robot đang mở sẽ tự cập nhật.
