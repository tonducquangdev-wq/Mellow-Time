# Rà soát MellowTime

## Nghiêm trọng và lỗi build

| Vị trí | Lỗi phát hiện và thay đổi |
| --- | --- |
| `package.json:6`, `package-lock.json` | Expo báo bảy gói lệch bộ phiên bản tương thích. Đã đồng bộ Expo 58.1.4, React Native 0.88.2, Worklets 0.13.3, Expo UI, Router, StatusBar và Screens bằng Expo CLI. React 19.3.0 và Reanimated 4.7.1 khớp với SDK 58. |
| `src/components/app-tabs.web.tsx:36`, `src/constants/Products.ts:1`, `src/components/ui/ProductCart.tsx:24` trước khi sửa | Ba lỗi TypeScript gồm ref không tương thích với Pressable, đường dẫn kiểu Product trỏ vào route không tồn tại và lệnh StyleSheet.create tham chiếu DOM StyleSheet. Đã sửa cả ba và giữ `strict: true`. |
| `src/app/_layout.tsx:10`, `src/app/index.tsx:1` | Root layout kết xuất trực tiếp workspace trong khi route index rỗng. Đã đưa workspace vào route index qua Expo Router Stack và dùng splash native theo cấu hình để bỏ lớp chặn tương tác lúc khởi động. |
| `app.json:6`, `app.json:11`, `app.json:23`, `app.json:34` | Đã xác nhận cấu hình hỗ trợ xoay màn hình, scheme `mellowtime` và hai plugin Router, SplashScreen. Dùng `com.mellowtime.app` cho Android package và iOS bundle identifier của bản phát triển. Android dùng chế độ bàn phím `resize` và chặn hai quyền lưu trữ cũ do cấu hình mặc định thêm vào. |
| `src/context/mellowtime-reducer.ts:50`, `src/context/mellowtime-context.tsx:46` | Interval cũ bỏ phần focus cuối pha, chỉ xử lý một pha sau khi bị treo và đặt lại mốc cho pha tiếp theo. Reducer giờ tính thời gian đến từng mốc `endsAt` và cộng cả phần giây lẻ khi pause/reset. Khi quay lại app, nó bắt kịp số pha đã qua, kể cả nhiều chu kỳ. Với auto-advance tắt, pha tiếp theo chờ Start. |
| `src/components/glass-panel.tsx:13` | Điều kiện cũ thử render native GlassView trên mọi bản iOS. Giờ chỉ kích hoạt khi cả hai API báo hỗ trợ, đặt kính ở lớp nền và giữ nội dung trong View thường. Web dùng backdrop blur. Android và iOS cũ dùng nền bán trong suốt có viền, tránh phụ thuộc vào shadow/elevation bị cắt. |

## Lỗi UI/UX mobile

| Vị trí | Lỗi phát hiện và thay đổi |
| --- | --- |
| `src/components/mellowtime-app.tsx:17`, `src/components/mellowtime-app.tsx:40` | Safe area cũ bỏ mép trái/phải. Bố cục dọc chia hai ScrollView tranh chiều cao và bố cục ngang lặp lại timer. Kiểm thử sau khi chỉnh bố cục phát hiện ScrollView trên Android ghi đè tỷ lệ chiều rộng, nên đặt tỷ lệ trên View bọc ngoài. Dùng safe area bốn cạnh, một vùng cuộn chung ở dọc và mỗi cột một vùng cuộn ở ngang. Giữ RightPanel khi xoay. |
| `src/components/right-panel.tsx:32`, `src/components/timer/left-panel.tsx:34` | Tab, chip phiên và tên tác vụ có thể cắt chữ hoặc đè lên nhau ở màn hình hẹp. Tab và chip cho phép xuống hàng, đồng hồ tự co theo chiều rộng và tên tác vụ giới hạn hai dòng với nhãn đầy đủ cho trình đọc màn hình. |
| `src/components/modules/tasks-panel.tsx:26`, `src/components/modules/tasks-panel.tsx:50` | Bàn phím có thể che ô nhập và tác vụ dài dồn hết vào một danh sách render trực tiếp. Tasks dùng FlatList làm vùng cuộn duy nhất, cho phép chạm nút Thêm khi bàn phím mở và cuộn ô nhập vào phần viewport nhìn thấy. |
| `src/components/modules/tasks-panel.tsx:132`, `src/components/modules/sounds-panel.tsx:39`, `src/components/modules/settings-panel.tsx:17` | Các nút xóa, checkbox, âm lượng và switch dưới 40 điểm. Mục tiêu chạm của workspace đã tăng lên ít nhất 44 điểm, kèm nhãn cho các thao tác dùng biểu tượng. |
| `src/context/mellowtime-reducer.ts:124`, `src/context/mellowtime-reducer.ts:136` | Hoàn thành task active vẫn để nó gắn nhãn tập trung, và task đã hoàn thành vẫn có thể được chọn. Khi hoàn thành hoặc xóa task active, reducer chọn task chưa hoàn thành tiếp theo hoặc xóa lựa chọn. Deadline của timer được giữ trong cả hai thao tác. |
| `src/components/modules/analytics-panel.tsx:8` | Số phút live được cộng dồn nhưng nhãn cũ gọi đó là phiên đang chạy. Nhãn giờ mô tả thời gian tích lũy từ khi mở ứng dụng. Thẻ thống kê và tiêu đề biểu đồ xuống hàng nếu thiếu ngang. |

## Hiệu năng và mã thừa

- `src/context/mellowtime-context.tsx:65`, `src/context/mellowtime-context.tsx:91` — Selector cũ vẫn đăng ký toàn bộ context nên thay đổi timer kéo theo mọi module. Đã dùng snapshot theo trường, dừng interval khi background và dọn interval cùng listener khi unmount.
- `src/components/timer/left-panel.tsx:33`, `src/components/right-panel.tsx:13` — Gộp JSX timer trùng và chuyển dữ liệu điều hướng có kiểu ra khỏi render. Các biểu tượng dùng `SymbolViewProps` thay cho `any`.
- `eslint.config.js:1`, `src/hooks/use-has-mounted.ts:7`, `src/hooks/use-color-scheme.web.ts:5` — Thêm cấu hình ESLint SDK 58, bỏ hai lần cập nhật state đồng bộ trong effect hydration và dọn import trùng.
- `src/constants/Products.ts` và `src/components/ui/ProductCart.tsx` là mã bài tập chưa có route sử dụng. Hai tệp được giữ và đã có thể type-check.

## Phạm vi tính năng

Timer có thể khôi phục khi ứng dụng trở lại foreground trong cùng tiến trình. Dữ liệu MellowTime hiện vẫn ở bộ nhớ. Đóng hẳn ứng dụng hoặc hệ điều hành hủy tiến trình sẽ mất phiên. Sounds, tiếng báo hoàn thành và lịch sử Analytics vẫn dùng dữ liệu hoặc trạng thái demo của dự án.

## Kết quả xác minh

- TypeScript strict và ESLint hoàn tất với 0 lỗi và 0 cảnh báo lint. Expo Doctor đạt 20/20, Expo Install Check xác nhận bộ thư viện tương thích SDK 58 và Expo Config Introspect xác nhận cấu hình native được sinh.
- Metro export thành công cho Android, iOS và Web.
- Expo Go trên emulator Pixel 7 đã qua Start/Pause, khóa và đánh thức màn hình khi timer đang chạy, thêm và xóa task, nhập với bàn phím Android đang hiện, và xoay ngang với hai cột hiển thị đúng tỷ lệ.
- Edge chạy đủ bốn module ở 375×667, 390×844, 412×915 và 430×932, cùng bốn kích thước ngang tương ứng. Kiểm tra kích thước vùng chạm, tràn ngang, thêm và xóa task, Start/Pause đều qua.
- Kiểm thử reducer qua các ca pause/resume phần giây, kết thúc pha đúng mốc, pha dài ở phiên focus thứ tư, bắt kịp 200 chu kỳ, auto-advance tắt, reset, thay đổi settings và xóa task active.
- Chưa chạy trên iPhone hoặc iOS Simulator, nên Liquid Glass, bàn phím và safe area iOS mới được kiểm tra qua API, mã nguồn và bundle. Chưa cài Development Build.
- `npm audit` còn ba mục mức trung bình trong chuỗi Expo → Expo Fingerprint → minimatch. Npm chưa đề xuất bản sửa trong SDK 58. [Thông báo minimatch về xử lý glob](https://github.com/advisories/GHSA-g3hv-75wg-m249) · [Thông báo minimatch về escape](https://github.com/advisories/GHSA-c859-jr93-m5j4)

## Nguồn đối chiếu

- [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)
- [Expo GlassEffect SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)
- [Expo app config SDK 58](https://docs.expo.dev/versions/v58.0.0/config/app/)
- [React Native KeyboardAvoidingView](https://reactnative.dev/docs/keyboardavoidingview)
