# Báo cáo tổng quan dự án MellowTime

## 1. Tổng quan dự án (Project Overview)

MellowTime là không gian tập trung cá nhân trên iOS, Android và Web. Màn hình chính kết hợp đồng hồ Pomodoro, danh sách việc cần làm, điều khiển âm thanh môi trường, thống kê và cài đặt. Giao diện dùng kính mờ trên nền xanh sage đậm, chữ sáng và màu nhấn vàng be.

| Thành phần | Kiến trúc hiện tại |
| --- | --- |
| Nền tảng | Expo SDK 58, React 19.3, React Native 0.88.2 và TypeScript 6 ở chế độ strict. Web dùng React Native Web và React DOM. |
| Điều hướng | Expo Router theo cấu trúc tệp. `src/app/_layout.tsx` tạo `Stack` cho `/` và `/explore`. Route `/` ẩn header, còn `/explore` hiển thị nội dung hướng dẫn từ template Expo. |
| Màn hình chính | `src/app/index.tsx` xuất `MellowTimeApp`. Các mục Sounds, Tasks, Analytics và Settings là tab nội bộ chọn bằng `activeModule`, dùng chung store trong màn hình chính. |
| Quản lý trạng thái | Context cung cấp store trong bộ nhớ. Reducer xử lý action có kiểu và các component đăng ký từng lát trạng thái qua `useSyncExternalStore`. |
| Phạm vi báo cáo | Phân tích tĩnh ba tệp cấu hình gốc và toàn bộ `src/`. Phần `assets/` dựa trên tên tệp và chỗ tham chiếu trong mã nguồn hoặc cấu hình. |

## 2. Cấu trúc thư mục (Directory Tree)

```text
src/
├── app/
│   ├── _layout.tsx                 — Stack gốc và theme điều hướng theo hệ thống
│   ├── index.tsx                   — Route chính, xuất workspace MellowTime
│   └── explore.tsx                 — Route hướng dẫn Expo với các mục mở rộng
├── components/
│   ├── animated-icon.module.css    — Style nền logo động của bản Web
│   ├── animated-icon.tsx           — Logo và lớp phủ splash động trên native, mã mẫu
│   ├── animated-icon.web.tsx       — Logo động Web và stub lớp phủ splash, mã mẫu
│   ├── app-tabs.tsx                — NativeTabs Home/Explore của template
│   ├── app-tabs.web.tsx            — Tabs Web và các nút điều hướng của template
│   ├── external-link.tsx           — Link mở trình duyệt trong app trên native, tab mới trên Web
│   ├── glass-panel.tsx             — Bề mặt kính dùng chung, có biến thể theo nền tảng
│   ├── hint-row.tsx                — Hàng gợi ý kèm đoạn mã của template
│   ├── mellowtime-app.tsx          — Provider, safe area, nền và bố cục responsive
│   ├── right-panel.tsx             — Thanh tab nội bộ và vùng hiển thị module
│   ├── themed-text.tsx             — Kiểu chữ và màu chữ theo theme sáng/tối
│   ├── themed-view.tsx             — View lấy màu nền từ theme sáng/tối
│   ├── web-badge.tsx               — Badge hiển thị phiên bản Expo trên Explore Web
│   ├── modules/
│   │   ├── analytics-panel.tsx     — Thẻ thống kê, số phút live và biểu đồ tuần mẫu
│   │   ├── settings-panel.tsx      — Công tắc tự chuyển pha và âm thanh hoàn thành
│   │   ├── sounds-panel.tsx        — Thẻ âm thanh, trạng thái phát và điều chỉnh âm lượng
│   │   └── tasks-panel.tsx         — Ô nhập, danh sách ảo hóa và thao tác với nhiệm vụ
│   ├── timer/
│   │   └── left-panel.tsx          — Logo, chọn pha, đồng hồ, điều khiển và tiến độ
│   └── ui/
│       ├── ProductCart.tsx         — Khung giỏ hàng mẫu, chưa nối dữ liệu hoặc xử lý nút
│       └── collapsible.tsx         — Mục có thể mở rộng với hiệu ứng xuất hiện
├── constants/
│   ├── Products.ts                 — Danh mục ba sản phẩm tĩnh dùng cho bài tập
│   ├── mellowtime-theme.ts         — Token kính mờ, cấu hình Pomodoro và dữ liệu mẫu
│   └── theme.ts                    — Màu sáng/tối, font và spacing của template
├── context/
│   ├── mellowtime-context.tsx      — Store, provider, selector và lịch cập nhật đồng hồ
│   └── mellowtime-reducer.ts       — Trạng thái ban đầu và quy tắc xử lý action
├── hooks/
│   ├── use-color-scheme.ts         — Xuất lại hook màu hệ thống của React Native
│   ├── use-color-scheme.web.ts     — Theme sáng trước hydration, theme hệ thống sau đó
│   ├── use-has-mounted.ts          — Snapshot phân biệt render máy chủ và trình duyệt
│   ├── use-pomodoro.ts             — Định dạng đồng hồ, tính tiến độ và gửi action timer
│   └── use-theme.ts                — Chọn bảng màu sáng/tối cho UI template
├── types/
│   ├── Products.ts                 — Kiểu Product cho danh mục mẫu
│   ├── layout.ts                   — Kiểu và quy tắc phân loại viewport
│   └── mellowtime.ts               — Kiểu miền nghiệp vụ, state, action và metadata pha
└── global.css                      — Biến CSS cho các nhóm font Web
```

```text
assets/
├── expo.icon/
│   ├── icon.json                   — Tên tệp mô tả bộ icon iOS
│   └── Assets/
│       ├── expo-symbol 2.svg       — Tệp biểu tượng trong bộ icon iOS
│       └── grid.png                — Tệp lưới trong bộ icon iOS
└── images/
    ├── android-icon-background.png — Lớp nền adaptive icon Android
    ├── android-icon-foreground.png — Lớp tiền cảnh adaptive icon Android
    ├── android-icon-monochrome.png — Lớp đơn sắc adaptive icon Android
    ├── background.png              — Ảnh nền workspace trên Web
    ├── expo-badge-white.png         — Tài nguyên badge Expo biến thể trắng
    ├── expo-badge.png               — Tài nguyên badge Expo mặc định
    ├── expo-logo.png                — Logo dùng trong component động mẫu
    ├── favicon.png                  — Favicon của bản Web
    ├── icon.png                     — Icon mặc định trong cấu hình Expo
    ├── logo-glow.png                — Lớp sáng của logo động mẫu
    ├── react-logo.png               — Logo React dùng trong mục ảnh của Explore
    ├── react-logo@2x.png            — Biến thể logo React mật độ 2×
    ├── react-logo@3x.png            — Biến thể logo React mật độ 3×
    ├── splash-icon.png              — Biểu tượng màn hình khởi động
    ├── tabIcons/
    │   ├── explore.png              — Icon tab Explore mật độ mặc định
    │   ├── explore@2x.png           — Icon tab Explore mật độ 2×
    │   ├── explore@3x.png           — Icon tab Explore mật độ 3×
    │   ├── home.png                 — Icon tab Home mật độ mặc định
    │   ├── home@2x.png              — Icon tab Home mật độ 2×
    │   └── home@3x.png              — Icon tab Home mật độ 3×
    └── tutorial-web.png             — Ảnh minh họa trong route Explore
```

## 3. Cấu hình và thư viện (Configuration & Dependencies)

| Nhóm | Phiên bản khai báo và vai trò |
| --- | --- |
| Expo và React | `expo ~58.1.4`, `react 19.3.0`, `react-native 0.88.2`. |
| Điều hướng | `expo-router ~58.1.1` với điểm vào `expo-router/entry`, `react-native-screens ~4.31.0` và `expo-linking ~58.0.17`. |
| Hiển thị đa nền tảng | `react-dom 19.3.0`, `react-native-web ~0.21.4`, `react-native-safe-area-context ~5.11.1` và `react-native-gesture-handler ~3.3.0`. |
| Giao diện và tương tác | `expo-glass-effect ~58.0.6`, `expo-image ~58.0.19`, `expo-symbols ~58.0.5`, `expo-status-bar ~58.0.6` và `expo-web-browser ~58.1.0`. |
| Hoạt ảnh | `react-native-reanimated 4.7.1` và `react-native-worklets 0.13.3`. Reanimated được dùng trong mục thu gọn của Explore và các component logo mẫu. |
| Giữ sáng màn hình | `expo-keep-awake ~58.0.4` cho tùy chọn giữ sáng trên mobile. |
| Công cụ phát triển | `typescript ~6.0.3`, `@types/react ~19.3.0`, `eslint ^9.39.5` và `eslint-config-expo ~58.0.4`. `package.json` khai báo lệnh chạy riêng cho Android, iOS, Web và lệnh lint. |

| Cấu hình | Giá trị |
| --- | --- |
| `app.json` · Ứng dụng | Phiên bản `1.0.0`, `orientation: default`, scheme `mellowtime` và giao diện hệ thống `automatic`. |
| `app.json` · iOS và Android | Cùng định danh `com.mellowtime.app`. iOS dùng `assets/expo.icon`. Android dùng adaptive icon ba tài nguyên, `softwareKeyboardLayoutMode: resize`, tắt predictive back và chặn hai quyền đọc/ghi lưu trữ ngoài cũ. |
| `app.json` · Web | `output: server` và favicon `assets/images/favicon.png`. |
| `app.json` · Plugin | `expo-router`, `expo-splash-screen` và `expo-status-bar`. Splash dùng nền `#208AEF`, ảnh `splash-icon.png` và chiều rộng ảnh `76`. |
| `app.json` · Thử nghiệm | `typedRoutes` và `reactCompiler` đều bật. |
| `tsconfig.json` | Kế thừa `expo/tsconfig.base`, bật `strict: true`. Alias `@/*` trỏ tới `./src/*`, `@/assets/*` trỏ tới `./assets/*`. Phạm vi TypeScript khai báo tệp `.ts`, `.tsx` và các kiểu Expo sinh ra. |

## 4. Hệ thống design và theme (Design & Theme)

| Nhóm token | Giá trị và cách dùng |
| --- | --- |
| Nền và màu chủ đạo | `background` và `deepSage` `#172C29`, `forestGreen` `#354E49`, `mutedGreen` `#526F62`, `primarySage` `#A3BDA9`. |
| Chữ và điểm nhấn | Chữ chính `#F0F2EA`, chữ phụ `#AABBB0`, nhấn `#D5C7A1`, chữ trên màu nhấn `#172C29`. |
| Kính và đường viền | Nền kính đậm `rgba(23,44,41,0.52)`, biến thể mềm có alpha `0.38`. Viền kính trắng có alpha `0.18` hoặc `0.10`. Token kính sáng cũng được khai báo, workspace đang dùng bề mặt tối. |
| Typography | `GMType` có `display 96`, `h1 32`, `h2 20`, `body 15`, `bodySmall 13`, `caption 11`. Đồng hồ dùng chữ số có độ rộng đồng đều và cỡ hiển thị theo bố cục. |
| Khoảng cách và bo góc | `GMSpacing` từ `xs` đến `xl` lần lượt là `6, 12, 18, 24, 32`. `GMRadii` là `panel 24`, `card 20` và `pill 999`. |
| Theme template | `theme.ts` có bảng sáng/tối, font theo nền tảng, spacing từ `2` đến `64` và chiều rộng tối đa `800` cho nội dung Explore. `global.css` chứa nhóm font display, mono, rounded và serif. Display ưu tiên Spline Sans và Inter, rồi tới font hệ thống. |

| Dữ liệu khởi tạo | Giá trị |
| --- | --- |
| Pomodoro | Focus 25 phút, nghỉ ngắn 5 phút, nghỉ dài 15 phút, nghỉ dài sau mỗi 4 phiên focus. Tự chuyển pha và cờ âm thanh hoàn thành bật mặc định. |
| Nhiệm vụ | Ba mục mẫu về báo cáo tuần, đọc sách và luyện thuyết trình. Hai mục chưa xong, mục đầu được chọn làm nhiệm vụ đang tập trung. |
| Âm thanh | Mưa nhẹ `60%`, Rừng xanh `45%`, Sóng biển `50%`, Lửa trại `35%`. Chỉ Mưa nhẹ có cờ `playing` bật lúc khởi tạo. |
| Analytics | `95` phút hôm nay, chuỗi `6` ngày và dãy tuần `45, 70, 60, 85, 50, 95, 95` là số mẫu. Số phút focus từ khi mở app lấy từ timer thực tế. |
| Sản phẩm mẫu | `Products.ts` chứa ba sản phẩm mỹ phẩm, có metadata và URL ảnh. Danh mục nằm ngoài luồng MellowTime. |

## 5. Kiến trúc state và logic (State & Logic)

### Luồng cập nhật

```text
Thao tác UI hoặc tick timer
  → dispatch(MellowTimeAction)
  → mellowtimeReducer(state, action)
  → store lưu snapshot mới và báo cho subscriber
  → selector trả lát dữ liệu cho component
```

`MellowTimeProvider` tồn tại ở cấp màn hình chính, nên việc đổi tab nội bộ giữ phiên timer và dữ liệu đang dùng. `MellowTimeState` chứa trạng thái pha, bộ đếm focus, danh sách task, ID task active, danh sách sounds, cờ âm thanh tổng, tab hiện tại và settings. `useMellowTimeDispatch` gửi action trực tiếp vào store. `useMellowTimeSelector` dùng giá trị nguyên thủy hoặc tham chiếu ổn định trong state để tránh render lại khi lát dữ liệu được chọn giữ nguyên. Snapshot máy chủ lấy từ `INITIAL_STATE`.

| Action | Hành vi |
| --- | --- |
| `TICK` | Đối chiếu thời gian hiện tại với deadline, cập nhật phần còn lại, phút focus và chuyển pha khi đến hạn. |
| `TOGGLE_RUNNING` | Đối chiếu thời gian trước thao tác. Khi chạy, deadline bằng thời điểm hiện tại cộng phần còn lại. Khi tạm dừng, deadline được xóa và phần còn lại được giữ. |
| `PAUSE` | Tính thời gian đến timestamp dừng, cập nhật phút focus và phần còn lại, rồi đặt `endsAt: null`. Khi dừng do rời app hoặc tab, đặt `pausedByLeave: true`. Tiếp tục hoặc Reset xóa cờ. |
| `SET_MODE`, `RESET` | Đổi sang pha mới hoặc đặt lại pha hiện tại với thời lượng cấu hình và trạng thái dừng. Chọn lại pha hiện tại chỉ đối chiếu thời gian. |
| `SET_MODULE` | Chọn `sounds`, `tasks`, `analytics` hoặc `settings` trong workspace. |
| `ADD_TASK`, `TOGGLE_TASK`, `DELETE_TASK`, `SET_ACTIVE_TASK` | Thêm, đổi trạng thái hoàn thành, xóa và chọn nhiệm vụ. Khi xóa hoặc hoàn thành task active, reducer chọn mục chưa hoàn thành tiếp theo nếu có. Việc chọn task kiểm tra ID hợp lệ và trạng thái chưa hoàn thành. |
| `TOGGLE_SOUND`, `SET_SOUND_VOLUME`, `SET_SOUND_MASTER` | Đổi cờ phát, giới hạn âm lượng từng track trong `0–100` và cập nhật cờ âm thanh tổng trong store. |
| `UPDATE_SETTINGS` | Đối chiếu timer trước khi gộp cấu hình. Thời lượng hợp lệ là số nguyên từ 1 đến 480 phút. Phiên đang chạy hoặc đã dừng giữa chừng giữ thời lượng đang dùng. Cấu hình mới áp dụng khi Reset hoặc sang pha mới. Pha chưa bắt đầu cập nhật ngay. |

### Đồng hồ Pomodoro

- `endsAt` là deadline khi đang chạy. `remainingMs` ghi phần còn lại đã tính và `phaseDurationMs` giữ thời lượng của pha để tính tiến độ.
- Provider kiểm tra mỗi `250 ms` khi ứng dụng đang hoạt động và chỉ gửi tick khi số giây hiển thị thay đổi hoặc đến deadline. Web gửi `PAUSE` khi `visibilitychange` báo tab bị ẩn. Mobile gửi `PAUSE` khi `AppState` chuyển sang `background`. Khi quay lại, banner cho phép bấm **Tiếp tục** từ phần thời gian còn lại.
- Công tắc `keepScreenAwake` mặc định tắt. Khi bật trên mobile, provider giữ sáng trong lúc timer chạy và giải phóng yêu cầu khi dừng, tắt công tắc hoặc unmount.
- Pha focus hoàn thành cập nhật `completedFocusInCycle` và `totalFocusSessions`. Phần thời gian ở mode focus tích lũy vào `focusedMinutesLive`. Kết thúc nghỉ quay về focus, còn lần focus thứ tư trong chu kỳ dẫn tới nghỉ dài.
- Tự chuyển pha lấy deadline cũ làm mốc bắt đầu pha kế tiếp. Reducer có thể đi qua nhiều pha, đồng thời tính gộp chu kỳ trọn vẹn sau một khoảng vắng dài. Khi tắt tự chuyển, pha kế tiếp được chuẩn bị và chờ Start.

| Hook | Vai trò |
| --- | --- |
| `usePomodoro` | Đọc pha, deadline gián tiếp qua cờ đang chạy, số chu kỳ và thời gian còn lại. Định dạng `MM:SS`, tính tiến độ `0–1` và cung cấp lệnh chọn pha, Start/Pause, Reset. |
| `useHasMounted` | Trả snapshot `false` khi render máy chủ và `true` phía trình duyệt để bố cục/theme đổi sau hydration. |
| `useColorScheme` | Đọc màu hệ thống trên native. Bản Web dùng theme sáng trước hydration rồi đọc màu hệ thống. |
| `useTheme` | Chọn bảng `Colors.light` hoặc `Colors.dark` cho nhóm component template. |

## 6. Hệ thống UI và modules (UI & Modules)

| Nhóm | Thành phần và trách nhiệm |
| --- | --- |
| Khung ứng dụng | `MellowTimeApp` cung cấp store, safe area bốn cạnh, thanh trạng thái sáng, nền và các lớp trang trí. Web dùng ảnh nền, còn native dùng nền sage và các lớp màu. |
| Thành phần dùng chung | `GlassPanel` dùng Liquid Glass từ iOS 26 khi kiểm tra API báo hỗ trợ, `backdropFilter` trên Web và nền bán trong suốt trên Android hoặc iOS thiếu hỗ trợ. `ThemedText`, `ThemedView`, `ExternalLink`, `Collapsible` và `WebBadge` phục vụ giao diện Explore. |
| Điều khiển focus | `LeftPanel` hiển thị ba pha, đồng hồ, Start/Pause, Reset, tên task active, số chấm chu kỳ và tiến độ pha. |
| Vùng module | `RightPanel` hiển thị bốn tab có nhãn và trạng thái được chọn. Sounds, Analytics và Settings cuộn bằng `ScrollView`. Tasks dùng `FlatList` với các điều khiển phía trên nằm trong header khi cần. |

| Bố cục | Điều kiện và cách hiển thị |
| --- | --- |
| Mobile Portrait | Bề rộng khả dụng dưới `768` và không thỏa điều kiện Mobile Landscape. Timer nằm trên thanh tab và nội dung module trong cùng vùng cuộn. |
| Mobile Landscape | Rộng hơn cao và chiều cao dưới `520`. Hai vùng cuộn độc lập, timer khoảng `45%` và module khoảng `55%`. |
| Desktop | Các trường hợp còn lại có chiều rộng từ `768`. Hai cột `42/58`, đổi thành `33/67` từ `1100`. |
| Tính kích thước và bàn phím | Bề rộng trừ safe-area inset hai bên. Web dùng khung ban đầu `1100×800` cho render máy chủ rồi cập nhật theo viewport. Android dùng chiều cao màn hình để việc mở bàn phím ít tác động tới phân loại bố cục. iOS dùng `KeyboardAvoidingView` và Android dùng chế độ `resize`. |

| Module | Chức năng hiện tại | Giới hạn |
| --- | --- | --- |
| **Sounds** | Bốn thẻ âm thanh có biểu tượng theo nền tảng, mô tả, nút phát/dừng và tăng/giảm âm lượng từng bước 10 điểm. | Thao tác đổi state giao diện. Store có cờ âm thanh tổng, hiện chưa có công tắc tổng trong module và chưa nối audio player. |
| **Tasks** | Thêm bằng nút hoặc phím Done, bỏ khoảng trắng đầu/cuối, đánh dấu hoàn thành, chọn task active và xóa. Danh sách ảo hóa. Khi cần, ô đang focus được cuộn lên trên vùng bị bàn phím che. | Task và lựa chọn tồn tại trong bộ nhớ của workspace. |
| **Analytics** | Hiển thị số phút focus tính từ lúc mở app, làm tròn tới phút, cùng tổng hôm nay, chuỗi ngày và biểu đồ tuần. | Tổng hôm nay, chuỗi ngày và biểu đồ tuần lấy từ dữ liệu mẫu. `totalFocusSessions` được cập nhật trong reducer nhưng module chưa hiển thị. |
| **Settings** | Bật/tắt tự chuyển pha và cờ âm thanh hoàn thành. Chỉnh Giờ và Phút riêng cho Focus, Short Break và Long Break. Lưu khi rời ô nhập hoặc bấm **Lưu**. Mobile có công tắc giữ sáng và hướng dẫn thu gọn về Screen Pinning, Guided Access và cuộc gọi. | Cờ âm thanh chưa nối tiếng báo. Việc ghim ứng dụng do người dùng chủ động bật trong hệ điều hành. |

## 7. Trạng thái hiện tại và đề xuất tiếp theo (Current Status & Roadmap)

### Tính năng có logic hoạt động

- Pomodoro ba pha với Start/Pause, Reset, chu kỳ nghỉ dài, tự chuyển pha và tự tạm dừng khi rời app hoặc tab. Banner khi quay lại cho phép tiếp tục phiên.
- Quản lý nhiệm vụ trong phiên, gồm xác định task active và tự chọn mục hợp lệ khi task đó hoàn thành hoặc bị xóa.
- Workspace có bố cục dọc/ngang/rộng, tab module, xử lý safe area và hỗ trợ nhập task khi bàn phím mở.
- Analytics có số phút focus live. Settings điều khiển tự chuyển pha, thời lượng từng pha và tùy chọn giữ sáng trên mobile.

### Phần chưa hoàn thiện hoặc dùng mẫu

- Task, settings, deadline và lịch sử chưa có lưu trữ cục bộ. Khi workspace được tạo lại sau reload hoặc tiến trình bị đóng, store nạp lại dữ liệu ban đầu.
- Sounds và tiếng báo kết thúc chưa có tài nguyên âm thanh hoặc bộ phát nối vào workspace. Analytics chưa có lịch sử phiên dùng cho thống kê theo ngày.
- `app-tabs.tsx`, `app-tabs.web.tsx`, các tệp `animated-icon*` và `hint-row.tsx` không có tham chiếu từ luồng route đang dùng. `ProductCart.tsx`, `constants/Products.ts` và `types/Products.ts` là nhóm bài tập tách khỏi workspace. Route `/explore` vẫn được khai báo trong Stack.
- Sau thay đổi gần nhất, type-check, lint, kiểm thử reducer và export Web đều thành công. Hành vi giữ sáng và nhận cuộc gọi vẫn cần xác minh trên thiết bị iOS hoặc Android.

### Lộ trình ưu tiên

| Ưu tiên | Bước tiếp theo | Kết quả mong đợi |
| --- | --- | --- |
| **P0** | Lưu cục bộ task, settings và snapshot timer có phiên bản schema. Khôi phục deadline và đối chiếu thời gian trước khi nhận thao tác đầu tiên. | Dữ liệu và trạng thái phiên quay lại đúng sau reload hoặc khởi động lại. |
| **P0** | Thêm ca kiểm thử reducer và luồng khôi phục cho pause/resume, chuyển nhiều pha, thay đổi settings và xóa task active. Kiểm tra vòng đời app, xoay màn hình và bàn phím trên iOS, Android và Web. | Có kiểm tra hồi quy cho logic thời gian và các thao tác chính trên từng nền tảng. |
| **P1** | Tích hợp phát âm thanh môi trường, âm lượng và tiếng báo kết thúc. Xác định hành vi khi nền, bị gián đoạn và chế độ im lặng. | Sounds và công tắc trong Settings điều khiển âm thanh thực. |
| **P1** | Ghi phiên focus có timestamp, tổng hợp theo ngày/múi giờ và thay thống kê mẫu. | Analytics phản ánh lịch sử focus thực tế. |
| **P2** | Rà lại vai trò của Explore, các component template, nhóm ProductCart, tài nguyên và dependencies liên quan trước khi dọn. | Cấu trúc repo tập trung vào workspace và giảm mã mẫu cần bảo trì. |
