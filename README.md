# 🌊 TN HanziQuiz — Ứng Dụng Học Từ Vựng & Luyện Viết Chữ Hán (PC & Mobile)

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Windows-.EXE-0284c7?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Capacitor Android](https://img.shields.io/badge/Android-.APK-0d9488?logo=android&logoColor=white)](https://capacitorjs.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-0891b2)](https://web.dev/progressive-web-apps/)

**TN HanziQuiz** là ứng dụng học tiếng Trung đa nền tảng (có sẵn **file cài đặt `.exe` cho Windows**, **file `.apk` cho Android**, và **Web/PWA**), hoạt động **100% Local-First** không cần server hay cơ sở dữ liệu đám mây.

---

## 📦 Tải về & Cài đặt ngay (Không cần cài môi trường)

Mở trang **[GitHub Releases](https://github.com/tathainguyen/TN_HanziQuiz/releases)** trên bất kỳ máy tính hay điện thoại nào để tải bản cài đặt mới nhất:

| Nền tảng | File tải về | Cách sử dụng |
| :--- | :--- | :--- |
| **Windows PC (Cài đặt)** | `TN-HanziQuiz-*-Setup.exe` | Chạy file để cài đặt đầy đủ kèm shortcut trên Desktop & Start Menu. |
| **Windows PC (Chạy ngay)** | `TN-HanziQuiz-*-Portable.exe` | Mở lên dùng ngay lập tức, không cần cài đặt (tiện mang đi nhiều máy). |
| **Điện thoại Android** | `TN-HanziQuiz-*-android.apk` | Tải về máy, chạm mở để cài đặt *(cho phép cài từ nguồn không xác định nếu Android yêu cầu)*. |

> 💡 **Đồng bộ dữ liệu giữa các máy:** Vào tab **Dữ liệu** → **Xuất file sao lưu (.json)** trên máy cũ và **Nhập file sao lưu (.json)** trên máy mới.

---

## ✨ Tính năng chính

### 1. 📚 Quản lý bộ từ vựng & Nhập liệu thông minh
- Tổ chức từ vựng theo từng bộ (**Deck**) theo bài học, chủ đề hoặc cấp độ HSK; đi kèm sẵn bộ mẫu **20 từ HSK 1**.
- **Nhập nhanh hàng loạt (Bulk Import):** Dán trực tiếp 20+ từ từ Excel / Google Sheets / Notepad (hỗ trợ các dấu tách `|`, `Tab`, `;`, `,`).
- **Tự động điền Pinyin & Chuyển dấu thanh điệu:**
  - Nhập 2 cột `Chữ Hán | Nghĩa` — app tự động sinh Pinyin nhờ `pinyin-pro`.
  - Gõ thanh điệu số (ví dụ `ni3 hao3`, `lv4 cha2`) tự động chuyển thành `nǐ hǎo`, `lǜ chá`.
- **Phát âm tiếng Trung tùy chỉnh tốc độ (`0.4x` – `1.6x`):**
  - Tự động dùng **Native Android TTS** trên bản `.apk` và **Web Speech API (`zh-CN`)** trên Windows/Web.
  - Điều chỉnh tốc độ đọc linh hoạt bằng thanh trượt/nút chọn nhanh (`0.5x`, `0.75x`, `0.9x`, `1.15x`, `1.4x`) ngay cạnh nút loa hoặc trong tab **Dữ liệu**.

### 2. 🎯 Trắc nghiệm đa chiều & Chống học vẹt
- **10 chế độ hỏi – đáp linh hoạt:**
  - Hỏi `Chữ Hán` → Chọn `Pinyin + Nghĩa`, `Pinyin`, hoặc `Nghĩa Việt`.
  - Hỏi `Pinyin` → Chọn `Chữ Hán`, `Chữ Hán + Nghĩa`, hoặc `Nghĩa Việt`.
  - Hỏi `Nghĩa Việt` → Chọn `Chữ Hán`, `Pinyin`, hoặc `Chữ Hán + Pinyin`.
  - **Chế độ Hỗn hợp ngẫu nhiên (Mixed Mode):** Tự động đổi kiểu hỏi ở mỗi câu.
- **Đảo thứ tự khoa học:** Dùng thuật toán **Fisher-Yates Shuffle** (đảm bảo vòng làm lại không lặp lại thứ tự cũ), kết hợp đảo ngẫu nhiên vị trí 4 đáp án A/B/C/D.
- **Đáp án nhiễu thông minh (Smart Distractors):** Ưu tiên ghép các đáp án sai có **cùng số lượng chữ Hán** để tránh đoán mò theo độ dài từ.
- **Phản hồi tức thì & Ôn từ sai:** Chấm đúng/sai ngay, xem giải thích + mở xem cách viết chữ Hán ngay tại câu vừa làm; cuối bài có nút **"Ôn lại riêng các từ vừa sai"**.

### 3. ✍️ Xem thứ tự nét & Tập viết chữ Hán (kiểu Hanzii)
- **Tự động lặp lại liên tục (Auto-Loop):** Khi xem cách viết, chữ Hán tự động lặp lại liên tục sau mỗi lần viết xong (có nút **Tạm dừng / Tiếp tục**, **Viết lại** và công tắc bật/tắt lặp).
- **Tự động tách từ ghép thành từng chữ đơn** (ví dụ `学习` → tab `学` và `习`).
- **Khung chữ Mễ (米字格)** tông xanh biển dịu mắt, chạy từng nét, chỉnh tốc độ viết (`0.5x`, `1x`, `1.8x`), bật/tắt nét mờ, **tô màu bộ thủ**, và **dải minh họa thứ tự từng nét (`1 → N`)**.
- **Chế độ Tập viết tương tác:** Dùng chuột (PC) hoặc ngón tay (Mobile) vẽ trực tiếp lên khung, chấm đúng/sai từng nét và tự nháy gợi ý khi vẽ sai.
- **Cache nét chữ offline:** Mỗi chữ sau khi tải 1 lần sẽ được lưu cục bộ trên máy để xem lại không cần mạng.

---

## 🎨 Hệ thống màu sắc khoa học (Ocean Calm Palette)

Ứng dụng sử dụng bảng màu **Xanh biển dịu mắt** theo tỷ lệ **60 – 30 – 10** để giảm mỏi mắt khi học lâu:
- **60% Nền sương xanh trung tính (`#f3f7fb` / `#ffffff` / `slate`):** Chống chói, dịu mắt.
- **30% Xanh biển chủ đạo (`#0284c7` / `#0369a1`):** Điềm tĩnh, tập trung cao khi đọc chữ Hán & Pinyin.
- **10% Màu ngữ nghĩa chức năng:** Chỉ giữ `emerald` cho đáp án đúng / mức độ thuộc và `rose` cho đáp án sai / thao tác xóa.

---

## 🏗️ Kiến trúc mở (Modular Architecture)

```text
├── .github/workflows/release.yml  # CI/CD tự động build Windows .exe & Android .apk lên Releases
├── electron/main.cjs              # Entrypoint đóng gói Windows Desktop (.exe)
├── android/                       # Dự án Capacitor Android (.apk)
├── build/icon.png                 # Biểu tượng ứng dụng (512x512)
└── src/
    ├── core/                      # Lõi thuần TypeScript (models, interfaces, Fisher-Yates, pinyin)
    ├── services/                  # IndexedDB (Dexie), Hybrid TTS (Web + Native Android), seed HSK 1
    ├── modules/                   # decks / hanzi-writer / quiz / settings (tách rời, dễ mở rộng)
    ├── shared/                    # Modal, SpeakButton (+ chỉnh tốc độ nhanh)
    └── App.tsx                    # Responsive Shell (PC Sidebar + Mobile Bottom Nav)
```

---

## 🚀 Phát triển & Tự đóng gói trên máy cá nhân

### Yêu cầu
- **Node.js** `>= 18` (khuyến nghị `v20+` / `v24+`) & `npm`

### Các lệnh chính

```bash
# Cài đặt thư viện
npm install

# Chạy chế độ dev (Web PC & Mobile cùng Wi-Fi)
npm run dev

# Build Web/PWA
npm run build

# Đóng gói file cài đặt & bản chạy ngay cho Windows (.exe -> thư mục release/)
npm run dist:win

# Đồng bộ bản build sang dự án Android (cần Android Studio / JDK 21 nếu tự build APK trên máy)
npm run android:sync
```

### Phát hành phiên bản mới lên GitHub Releases (Tự động build cả `.exe` & `.apk`)

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions sẽ tự động build cả **Windows `.exe` (Installer + Portable)** và **Android `.apk`** rồi đính kèm sẵn vào trang **Releases**.

---

## ⌨️ Phím tắt nhanh trên PC (khi làm trắc nghiệm)

| Phím | Chức năng |
| :--- | :--- |
| `1`, `2`, `3`, `4` | Chọn nhanh đáp án A, B, C, D |
| `Enter` hoặc `Space` | Chuyển sang câu tiếp theo (sau khi trả lời) |
| `W` | Mở nhanh khung xem cách viết chữ Hán của câu hiện tại |
| `Esc` | Đóng cửa sổ / modal đang mở |
