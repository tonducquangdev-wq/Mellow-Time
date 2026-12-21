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

Ứng dụng nạp [SDK Rio](https://rio-ai.pages.dev/sdk/rio.js) trực tiếp từ Cloudflare. [API dùng chung](https://rio-ai.pages.dev/api/rio-chat) nhận tin nhắn người dùng gửi, lịch sử hội thoại gần đây và mô tả công khai cố định về MellowTime. Context không lấy dữ liệu từ công việc, biểu mẫu, tài khoản hoặc bộ nhớ ứng dụng. SDK gọi API mà không gửi cookie hay khóa API. Nếu mất mạng hoặc dịch vụ hết hạn mức chung, Rio hiển thị lỗi để thử lại. Khi SDK không tải được, website vẫn sử dụng bình thường.

### Cập nhật SDK

MellowTime nạp SDK từ URL ổn định và để trình duyệt kiểm tra lại qua HTTP theo header cache của Cloudflare. Dự án không có service worker. Nếu bản SDK cũ từng được lưu trong Cache Storage, bộ nạp chỉ xóa mục khớp URL SDK, kể cả biến thể có tham số. Phiên đang mở giữ nguyên SDK và cuộc hội thoại khi chuyển trang.

Bản đã xác minh là **7.2.1**. Trình duyệt chỉ chạy nội dung khớp với giá trị Subresource Integrity trong `src/components/rio-assistant.web.tsx`. Khi Rio phát hành nội dung mới, cần xác minh bản phát hành rồi cập nhật `sdkIntegrity`. Rio chưa công bố manifest phát hành có chữ ký để xác minh tự động các bản tiếp theo.

Repo hiện không khai báo CSP riêng. Nếu hosting áp dụng CSP, thêm `https://rio-ai.pages.dev` vào chính sách `script-src` và `connect-src` hiện có. Với chính sách chặn style nội tuyến, dùng hash cho stylesheet Shadow DOM của SDK hoặc truyền nonce hợp lệ qua tùy chọn `styleNonce`. Xem [tài liệu Rio](https://github.com/tonducquangdev-wq/Rio-AI#rio-ai-sdk-72--chạm-mặt-để-nói-chuyện).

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
