# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Rio AI trên MellowTime Web

Chạy `npm run web` và mở địa chỉ localhost do Expo in ra. Khi triển khai, dùng HTTPS để trình duyệt cấp quyền micro. Rio được nạp bất đồng bộ sau khi layout gốc của Expo Router chạy trong trình duyệt. Widget dùng một instance chung cho các trang web.

- Chạm mặt Rio để bắt đầu nói, chạm lần nữa để dừng. Khi đọc xong câu trả lời, Rio sẽ nghe tiếp nếu phiên giọng nói còn mở.
- Nút bàn phím mở chat văn bản và cài đặt. Nếu không hỗ trợ giọng nói hoặc bị từ chối micro, Rio mở chat để bạn tiếp tục bằng văn bản. Có thể chọn Tiếng Việt hoặc English US trong chat nếu nhận dạng tự động chưa nhận đúng ngôn ngữ.
- Kéo mặt Rio để đổi vị trí. SDK lưu vị trí trong trình duyệt và giữ ngữ cảnh hội thoại trong phiên trang. Khi rảnh Rio có thể dịch chuyển nhẹ trong vùng cho phép.

MellowTime dùng bản **Rio SDK 7.3.1** đã ghim trong `public/rio/rio-7.3.1.js`. File này khớp bản [Rio-AI 592de7f](https://github.com/tonducquangdev-wq/Rio-AI/blob/592de7fad179ab85c4752a2fd3e700e56af714d5/dist/sdk/rio.js). [API dùng chung](https://rio-ai.pages.dev/api/rio-chat) nhận tin nhắn người dùng gửi, lịch sử hội thoại gần đây và mô tả công khai cố định về MellowTime. Rio không nhận công việc hay dữ liệu được lưu trong MellowTime. Khi SDK không tải được, phần còn lại của web vẫn sử dụng được.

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

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Lưu công việc và cài đặt

Công việc, việc đang chọn và cài đặt Pomodoro được lưu tự động trên thiết bị. Web lưu theo trình duyệt và địa chỉ website; app iOS/Android lưu cục bộ. Không có đồng bộ giữa thiết bị. Khi mở lại, đồng hồ bắt đầu ở thời lượng tập trung đã lưu, không tiếp tục phiên cũ. Dữ liệu không gửi cho Rio. Xóa dữ liệu website hoặc gỡ ứng dụng có thể xóa bản lưu.

## Âm thanh Pomodoro

Bật **Âm thanh hoàn thành** trong Cài đặt để nghe chuông khi kết thúc phiên tập trung hoặc phiên nghỉ. Dùng **Nghe thử** để kiểm tra âm lượng. Chuông không phải thông báo hệ điều hành và không kêu khi ứng dụng ở nền; đồng hồ vẫn tạm dừng khi rời ứng dụng như trước.

Mục **Âm thanh** có chín âm nền tổng hợp. Bật nhiều lớp cùng lúc, chỉnh âm lượng riêng từng lớp, hoặc chọn **Tắt tất cả**. Mức âm từng lớp được lưu trên thiết bị, nhưng app không tự phát khi mở lại và âm nền vẫn dừng khi rời ứng dụng. Các tệp âm thanh đóng gói sẵn, được tạo bởi `scripts/generate-audio.py`; app không cần quyền micro để phát âm nền hay chuông.

## Cài Mellow Time từ bản web (PWA)

- **iPhone:** mở web trong Safari → Chia sẻ → Thêm vào MH chính.
- **Android / máy tính:** mở menu của Chrome hoặc Edge → Cài đặt ứng dụng, nếu trình duyệt có mục này.

Hãy mở app một lần có mạng và chờ trang tải xong trước khi dùng ngoại tuyến. Pomodoro, công việc và dữ liệu cục bộ vẫn dùng được khi mất mạng; Rio cần mạng để trò chuyện. Web không đồng bộ dữ liệu với thiết bị khác.

Chạy `npm run build:web` để tạo `dist` gồm app và service worker. Xem thử bằng web server cục bộ; trên môi trường thật cần HTTPS. Service worker chỉ lưu bộ tệp cố định từ bản dựng, không lưu API, tin nhắn Rio hay bản ghi cá nhân. Bản mới chờ các cửa sổ cũ đóng, không tự tải lại giữa phiên.

Logo gốc là `public/icons/mellow.svg`; chạy `bash scripts/export-brand-icons.sh` (Inkscape và ImageMagick) để đồng bộ các kích thước PWA, biểu tượng trong app và tài sản iOS/Android. Việc cập nhật bản web không tự phát hành bản native mới.

## Chuyển dữ liệu sang địa chỉ web mới

Ở địa chỉ cũ, mở **Cài đặt → Sao lưu dữ liệu → Tải bản sao lưu**. Ở địa chỉ mới, mở cùng mục, chọn tệp JSON, xem số công việc và số ngày có lịch sử rồi xác nhận **Thay dữ liệu và tải lại**. Tệp chứa dữ liệu cá nhân; không gửi lên máy chủ. Thao tác thay dữ liệu đích, không gộp, nên tải bản sao lưu của địa chỉ đích trước nếu có dữ liệu cần giữ. Các cửa sổ đang mở ở địa chỉ đích nên tải lại sau khi nhập.
