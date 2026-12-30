# Mellow Time

Không gian tập trung: đồng hồ Pomodoro, âm nền nhiều lớp và danh sách công việc trong cùng một màn hình. [Mở bản web miễn phí](https://mellow-time.vercel.app/).

## Features

- Pomodoro có phiên tập trung, nghỉ ngắn và nghỉ dài; tùy chỉnh thời lượng và chuông.
- Laptop và tablet ngang có đồng hồ cạnh bảng công cụ; tablet dọc xếp đồng hồ lên trên. Chế độ **Tập trung sâu** trên web màn hình rộng mở cảnh rừng đêm 3D với góc nhìn rộng, không tự bật âm thanh. Nếu trình duyệt không hỗ trợ WebGL, app dùng cảnh minh họa thay thế.
- Trộn nhạc và âm nền cùng lúc, lưu bộ phối có tên và phát lại đúng mức âm lượng từng lớp.
- Danh sách công việc, chọn nhiệm vụ cho phiên tập trung và thống kê 7 ngày.
- Cài như app từ trình duyệt, dùng các chức năng chính ngoại tuyến sau lần mở đầu có mạng.
- Sao lưu JSON cục bộ để chuyển công việc, cài đặt và lịch sử sang trình duyệt hoặc URL khác.
- Rio trên web hỗ trợ chat chữ và giọng nói khi có mạng.

## Screenshots

![Mellow Time trên máy tính: đồng hồ Pomodoro và bảng âm nền](docs/screenshots/pomodoro.jpg)

| Trộn âm nền trên điện thoại | Danh sách công việc trên điện thoại |
| --- | --- |
| ![Mellow Time đang phát hai lớp âm nền trên điện thoại](docs/screenshots/am-nen.png) | ![Danh sách công việc mẫu trong Mellow Time trên điện thoại](docs/screenshots/cong-viec.png) |

## Video demo

[▶ Xem video demo Mellow Time (MP4, 22 giây)](https://mellow-time.vercel.app/demo/mellow-time.mp4)

[![Ảnh bìa video demo Mellow Time](public/demo/poster.jpg)](https://mellow-time.vercel.app/demo/mellow-time.mp4)

## Chạy cục bộ

```bash
npm ci
npm run web
# npm test       # kiểm tra logic và dữ liệu
# npm run lint   # kiểm tra mã
# npm run build:web
```

Bản web tĩnh nằm trong `dist`; dùng HTTPS trên môi trường thật cho PWA và micro. iOS/Android dùng Expo SDK 58, có thể chạy từ Expo CLI. Xem [tài liệu Expo](https://docs.expo.dev/) để thiết lập trình giả lập hoặc development build.

## Rio AI trên MellowTime Web

Chạy `npm run web` và mở địa chỉ localhost do Expo in ra. Khi triển khai, dùng HTTPS để trình duyệt cấp quyền micro. Rio được nạp bất đồng bộ sau khi layout gốc của Expo Router chạy trong trình duyệt. Widget dùng một instance chung cho các trang web.

- Chạm mặt Rio để bắt đầu nói, chạm lần nữa để dừng. Khi đọc xong câu trả lời, Rio sẽ nghe tiếp nếu phiên giọng nói còn mở.
- Nút bàn phím mở chat văn bản và cài đặt. Nếu không hỗ trợ giọng nói hoặc bị từ chối micro, Rio mở chat để bạn tiếp tục bằng văn bản. Có thể chọn Tiếng Việt hoặc English US trong chat nếu nhận dạng tự động chưa nhận đúng ngôn ngữ.
- Kéo mặt Rio để đổi vị trí. SDK lưu vị trí trong trình duyệt và giữ ngữ cảnh hội thoại trong phiên trang. Khi rảnh Rio có thể dịch chuyển nhẹ trong vùng cho phép.

MellowTime dùng bản **Rio SDK 7.3.1-mt.1** đã ghim trong `public/rio/rio-7.3.1-mt.1.js`. Bản này dựa trên [Rio-AI 592de7f](https://github.com/tonducquangdev-wq/Rio-AI/blob/592de7fad179ab85c4752a2fd3e700e56af714d5/dist/sdk/rio.js) và thêm tùy chọn khi giữ mặt Rio: nhập chữ, đổi ngôn ngữ và mở cài đặt. Chạm nhanh vẫn nói chuyện bằng giọng nói. [API dùng chung](https://rio-ai.pages.dev/api/rio-chat) nhận tin nhắn người dùng gửi, lịch sử hội thoại gần đây và mô tả công khai cố định về MellowTime. Rio không nhận công việc hay dữ liệu được lưu trong MellowTime. Khi SDK không tải được, phần còn lại của web vẫn sử dụng được.

### Cập nhật SDK

Khi nâng cấp, lấy file từ commit phát hành đã kiểm tra, thêm file có tên theo phiên bản mới, rồi cập nhật URL và giá trị Subresource Integrity trong `src/components/rio-assistant.web.tsx`. Không nạp JavaScript tự đổi phiên bản từ CDN. Giữ nguyên kiểm tra toàn vẹn nội dung.

Repo hiện không khai báo CSP riêng. Nếu hosting áp dụng CSP, cho phép script cùng nguồn và thêm `https://rio-ai.pages.dev` vào `connect-src` hiện có. Với chính sách chặn style nội tuyến, dùng hash cho stylesheet Shadow DOM của SDK hoặc truyền nonce hợp lệ qua tùy chọn `styleNonce`. Xem [tài liệu Rio](https://github.com/tonducquangdev-wq/Rio-AI#rio-ai-sdk-72--chạm-mặt-để-nói-chuyện).

### Kiểm tra

```bash
npx expo lint
npx tsc --noEmit
npx expo export --platform web
```

Để nghiệm thu giọng nói trên thiết bị, mở website bằng HTTPS, chạm mặt Rio, cấp quyền micro và nói một câu. Sau khi Rio đọc xong, nói tiếp để kiểm tra vòng lặp rồi chạm một lần nữa để dừng. Thử kéo robot và tải lại trang, sau đó từ chối quyền micro để kiểm tra chat dự phòng. Trên iPhone, kiểm tra cả chiều dọc và ngang với thanh Home.

## Lưu công việc và cài đặt

Công việc, việc đang chọn và cài đặt Pomodoro được lưu tự động trên thiết bị. Web lưu theo trình duyệt và địa chỉ website; app iOS/Android lưu cục bộ. Không có đồng bộ giữa thiết bị. Đồng hồ đang chạy tiếp tục theo thời điểm kết thúc đã lưu, kể cả khi đổi tab, chuyển ứng dụng hoặc đóng rồi mở lại. Khi quay lại, thời gian và thống kê được tính bù; đồng hồ đã tạm dừng thủ công vẫn giữ nguyên. Cài đặt tự chuyển phiên vẫn được áp dụng. Tệp sao lưu chỉ mang lịch sử và cài đặt, không mang đồng hồ đang chạy sang máy khác. Dữ liệu không gửi cho Rio. Xóa dữ liệu website hoặc gỡ ứng dụng có thể xóa bản lưu.

## Đồng hồ theo công việc
Khi thêm công việc, nhập số phút tập trung (1–480) và nghỉ (0–480; 0 bỏ qua nghỉ). Công việc cũ chưa có thời lượng dùng mức tập trung/nghỉ đã lưu, có thể sửa ngay trong danh sách. Đồng hồ tập trung hiển thị tổng thời gian chưa hoàn thành; phiên nghỉ hiển thị thời gian nghỉ riêng. Bắt đầu từ công việc đang chọn, tự sang nghỉ theo thời lượng của việc vừa xong, tiếp tục các việc còn lại theo thứ tự và dừng khi hết danh sách (cài đặt tự chuyển việc vẫn có thể tắt). Đặt lại chỉ khôi phục thời lượng của việc chưa xong, không xóa lịch sử hoặc mở lại việc đã hoàn thành. Tiến độ từng việc, thời điểm kết thúc và lịch sử đã tính được lưu cùng checkpoint; bản sao lưu JSON vẫn chứa danh sách, thời lượng và lịch sử nhưng không mang phiên đang chạy sang thiết bị khác.

## Đồng hồ mini

Nút thu nhỏ cạnh Cài đặt mở một cửa sổ chỉ có mặt đồng hồ công nghệ giống đồng hồ chính (60 vạch, vòng tiến độ, điểm chỉ, trạng thái), tự co theo kích thước cửa sổ. Trình duyệt máy tính có Document Picture-in-Picture (Chrome/Edge tương thích) và HTTPS/localhost sẽ ghim cửa sổ nổi trên các tab khác. Safari/iOS hoặc trình duyệt không hỗ trợ chỉ mở đồng hồ mini bên trong trang; bản native dùng chế độ mini bên trong app. Bên dưới mặt đồng hồ có tên việc đang chọn, nút bắt đầu/tạm dừng và nghỉ/về tập trung dùng chung phiên. Đóng cửa sổ mini không dừng phiên. Khi đóng tab gốc, cửa sổ nổi cũng đóng, nhưng phiên vẫn được tính tiếp và khôi phục lúc mở lại.

## Âm thanh Pomodoro

Bật **Âm thanh hoàn thành** trong Cài đặt để nghe chuông khi kết thúc phiên tập trung hoặc phiên nghỉ. Dùng **Nghe thử** để kiểm tra âm lượng. Chuông không phải thông báo hệ điều hành và không kêu khi ứng dụng ở nền; đồng hồ vẫn tiếp tục tính thời gian. Khi ứng dụng bị hệ điều hành đình chỉ hoặc đóng hẳn, chuông không được đảm bảo phát đúng lúc; khi mở lại đồng hồ sẽ cập nhật theo thời gian thực.

Mục **Âm thanh** chia thành **Nhạc thư giãn** (piano, guitar, lo-fi và handpan) và **Âm nền** (11 lớp, gồm hai bản mưa, mưa giông và sấm lớn). Hai nhóm có thể phát cùng nhau. Bật nhiều lớp cùng lúc, chỉnh âm lượng riêng từng lớp, hoặc chọn **Tắt tất cả**. Bấm **Lưu bộ phối** để giữ các âm đang phát và âm lượng của chúng. Để phát lại, mở **Bộ phối** rồi chọn tên đã lưu. Bộ phối và mức âm lưu trên thiết bị, có trong tệp sao lưu JSON. App không tự phát khi mở lại và âm nền vẫn dừng khi rời ứng dụng. App đóng gói các tệp trong `assets/audio`, gồm các bản tối ưu từ `src/sound` cùng piano, lo-fi, tiếng ồn nâu và chuông Pomodoro do dự án tổng hợp. App không cần quyền micro để phát âm nền hay chuông.

## Cài Mellow Time từ bản web (PWA)

- **iPhone:** mở web trong Safari → Chia sẻ → Thêm vào MH chính.
- **Android / máy tính:** mở menu của Chrome hoặc Edge → Cài đặt ứng dụng, nếu trình duyệt có mục này.

Hãy mở app một lần có mạng và chờ trang tải xong trước khi dùng ngoại tuyến. Pomodoro, công việc và dữ liệu cục bộ vẫn dùng được khi mất mạng; Rio cần mạng để trò chuyện. Web không đồng bộ dữ liệu với thiết bị khác.

Chạy `npm run build:web` để tạo `dist` gồm app và service worker. Xem thử bằng web server cục bộ; trên môi trường thật cần HTTPS. Service worker chỉ lưu bộ tệp cố định từ bản dựng, không lưu API, tin nhắn Rio hay bản ghi cá nhân. Bản mới chờ các cửa sổ cũ đóng, không tự tải lại giữa phiên.

Logo gốc là `public/icons/mellow.svg`; chạy `bash scripts/export-brand-icons.sh` (Inkscape và ImageMagick) để đồng bộ các kích thước PWA, biểu tượng trong app và tài sản iOS/Android. Việc cập nhật bản web không tự phát hành bản native mới.

## Chuyển dữ liệu sang địa chỉ web mới

Ở địa chỉ cũ, mở **Cài đặt → Sao lưu dữ liệu → Tải bản sao lưu**. Ở địa chỉ mới, mở cùng mục, chọn tệp JSON, xem số công việc và số ngày có lịch sử rồi xác nhận **Thay dữ liệu và tải lại**. Tệp chứa dữ liệu cá nhân; không gửi lên máy chủ. Thao tác thay dữ liệu đích, không gộp, nên tải bản sao lưu của địa chỉ đích trước nếu có dữ liệu cần giữ. Các cửa sổ đang mở ở địa chỉ đích nên tải lại sau khi nhập.

## Analytics và quyền riêng tư

Bản web chính dùng [Vercel Web Analytics trên Hobby](https://vercel.com/docs/analytics/limits-and-pricing) để đếm lượt mở trang chính. App gửi tối đa một lượt xem mỗi lần tải trang, bỏ query và fragment, không ghi sự kiện thao tác hoặc nội dung công việc, đồng hồ hay chat Rio. Không bật analytics ở localhost, preview hoặc bản native. [Chính sách riêng tư của Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy).
