# TN HanziQuiz

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Windows-Portable_.EXE-0284c7?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Capacitor](https://img.shields.io/badge/Android-.APK-0d9488?logo=android&logoColor=white)](https://capacitorjs.com/)

Ứng dụng học từ vựng tiếng Trung và luyện viết chữ Hán chạy đa nền tảng (**Windows PC**, **Android** và **Web/PWA**). Dữ liệu lưu hoàn toàn cục bộ trên thiết bị (Local-First), không cần máy chủ hay cơ sở dữ liệu ngoài; chuyển đổi dữ liệu giữa các thiết bị thông qua xuất/nhập file `.json`.

---

## Tải về & Sử dụng

Tải phiên bản mới nhất tại **[GitHub Releases](https://github.com/tathainguyen/TN_HanziQuiz/releases)**:

| Nền tảng | File phát hành | Cách dùng |
| :--- | :--- | :--- |
| **Windows (x64)** | `TN-HanziQuiz-*-Portable.exe` | Mở chạy trực tiếp, không cần cài đặt. |
| **Android** | `TN-HanziQuiz-*-android.apk` | Tải về và cài đặt trực tiếp trên điện thoại. |

---

## Tính năng

### 1. Kho từ vựng
- Lưu trữ tập trung toàn bộ từ vựng (Hán tự, Pinyin, Nghĩa tiếng Việt, Hán Việt, ví dụ, ghi chú).
- Tìm kiếm nhanh không phân biệt dấu theo **Chữ Hán**, **Pinyin** (`ni hao`, `nihao`) hoặc **Nghĩa tiếng Việt** (`xin chao`, `xin chào`).
- Lọc theo từng bộ từ hoặc các từ chưa gắn bộ.
- Thêm từng từ (tự động điền Pinyin từ chữ Hán, tự đổi thanh điệu số `ni3` → `nǐ`) hoặc **Nhập hàng loạt** (dán danh sách từ Excel/Notepad).
- Nghe phát âm, xem thứ tự nét và tập viết trực tiếp trên từng từ.

### 2. Bộ từ
- Gom từ vựng thành từng bài học hoặc chủ đề riêng để ôn tập.
- Khi tạo bộ mới hoặc chỉnh sửa bộ, có thể **Chọn từ có sẵn trong Kho từ vựng**, **Thêm thủ công** hoặc **Nhập hàng loạt**.
- Gỡ từ khỏi bộ hoặc xóa bộ từ vẫn giữ nguyên dữ liệu gốc trong **Kho từ vựng**.

### 3. Trắc nghiệm
- Hỗ trợ chọn đề từ 1 hoặc nhiều **Bộ từ**, hoặc lấy từ **Toàn bộ Kho từ vựng**.
- **10 chiều hỏi – đáp linh hoạt** giữa Chữ Hán, Pinyin và Nghĩa tiếng Việt, bao gồm **Chế độ Hỗn hợp ngẫu nhiên**.
- Đảo thứ tự câu hỏi theo thuật toán **Fisher-Yates** (tránh lặp thứ tự vòng trước), đảo vị trí 4 đáp án và ưu tiên ghép đáp án nhiễu cùng số chữ Hán.
- Chấm điểm tức thì, mở xem nét chữ ngay sau khi trả lời và hỗ trợ **Ôn lại riêng các từ vừa sai**.

### 4. Tập viết
- Tìm kiếm bằng **Chữ Hán**, **Pinyin** (có/không dấu) hoặc **Nghĩa tiếng Việt** với danh sách gợi ý trực tiếp từ Kho từ vựng và từ điển HSK cơ bản.
- Tự động tách từ ghép thành từng chữ đơn kèm Pinyin riêng; cho phép **nghe phát âm từng chữ đơn** hoặc **nghe cả từ**.
- Xem nét chữ tự động lặp liên tục (kèm Tạm dừng/Tiếp tục, Viết lại, Chạy từng nét, chỉnh tốc độ viết, tô màu bộ thủ, dải thứ tự nét `1 → N`) và chế độ **Tập viết tương tác** chấm đúng/sai từng nét.
- Tự động lưu cache cục bộ các chữ đã xem để sử dụng offline.

### 5. Cài đặt & Dữ liệu
- **Điều chỉnh tốc độ đọc phát âm (`0.4x` – `1.6x`)** đồng bộ trên toàn ứng dụng (hỗ trợ cả Web Speech API trên PC và Native Android TTS trên bản `.apk`).
- **Sao lưu / Khôi phục (`.json`):** Xuất toàn bộ Kho từ vựng, Bộ từ và tiến độ học để chuyển giữa PC và điện thoại.

---

## Phím tắt trên PC (màn hình Trắc nghiệm)

| Phím | Tác dụng |
| :--- | :--- |
| `1`, `2`, `3`, `4` | Chọn đáp án A, B, C, D |
| `Enter` / `Space` | Sang câu tiếp theo (sau khi trả lời) |
| `W` | Mở xem cách viết & phát âm từng chữ của câu hiện tại |
| `Esc` | Đóng cửa sổ đang mở |

---

## Cấu trúc mã nguồn

```text
├── .github/workflows/release.yml   # Tự động build Portable .exe & Android .apk lên Releases
├── electron/main.cjs               # Entrypoint đóng gói Windows Portable (.exe)
├── android/                        # Dự án Capacitor Android (.apk)
├── scripts/build-native.mjs        # Build bundle tối ưu cho Electron & Capacitor
└── src/
    ├── core/                       # Models, Interfaces, Shuffle, Pinyin & Search utils
    ├── services/                   # IndexedDB (Dexie), Hybrid TTS, HSK seed & mini-dict
    ├── modules/                    # library / decks / quiz / hanzi-writer / settings
    ├── shared/                     # Modal, SpeakButton
    └── App.tsx                     # Điều hướng chính (PC Sidebar & Mobile Bottom Nav)
```

---

## Phát triển & Đóng gói

Yêu cầu: **Node.js >= 18** và **npm**.

```bash
# Cài đặt thư viện
npm install

# Chạy môi trường phát triển (mở cả LAN cho điện thoại cùng Wi-Fi)
npm run dev

# Build Web/PWA
npm run build

# Đóng gói Windows Portable (.exe -> thư mục release/)
npm run dist:win

# Đồng bộ bản build sang Android (cần Android SDK / JDK 21 để tự build APK local)
npm run android:sync
```

### Phát hành phiên bản mới lên GitHub Releases

```bash
git tag v1.1.0
git push origin v1.1.0
```

GitHub Actions sẽ tự động build và đính kèm `TN-HanziQuiz-<version>-Portable.exe` và `TN-HanziQuiz-<version>-android.apk` vào mục **Releases**.

---

## Tài liệu kỹ thuật & Kinh nghiệm phát triển

Xem chi tiết toàn bộ công nghệ, kiến trúc dữ liệu, danh mục đầy đủ các tính năng lớn/nhỏ, cách tối ưu đóng gói và nhật ký xử lý sự cố thực tế tại [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md).
