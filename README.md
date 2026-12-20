# TN HanziQuiz

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Windows-Portable_.EXE-0284c7?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Capacitor](https://img.shields.io/badge/Android-.APK-0d9488?logo=android&logoColor=white)](https://capacitorjs.com/)

Ứng dụng học từ vựng tiếng Trung và luyện viết chữ Hán chạy đa nền tảng (**Windows PC**, **Android** và **Web/PWA**). Dữ liệu lưu hoàn toàn cục bộ trên thiết bị (Local-First), đóng gói sẵn **font giao diện offline** và **9.574 chữ Hán nét viết offline**, không cần máy chủ hay cơ sở dữ liệu ngoài; chuyển dữ liệu giữa các máy bằng xuất/nhập file `.json`.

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
- Lưu trữ tập trung toàn bộ từ vựng (Hán tự, Pinyin, Nghĩa tiếng Việt, Hán Việt, câu ví dụ, nghĩa câu ví dụ, ghi chú).
- Tìm kiếm nhanh không phân biệt dấu theo **Chữ Hán**, **Pinyin** (`ni hao`, `nihao`) hoặc **Nghĩa tiếng Việt** (`xin chao`, `xin chào`).
- Lọc theo từng bộ từ hoặc các từ chưa gắn bộ.
- **Thêm từ thông minh:** Gõ Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt ngay ở ô nhập để hiện gợi ý và tự điền trọn bộ 1 chạm (Chữ Hán, Pinyin, Nghĩa, Hán Việt, Câu ví dụ & Bản dịch ví dụ); nút **Tự điền tất cả** tra từ điển HSK tích hợp sẵn (~230 từ cốt lõi) và tự động dịch nghĩa online dự phòng cho từ hiếm; tự đổi thanh điệu số (`ni3` → `nǐ`).
- **Nhập hàng loạt:** Dán nhanh danh sách 20+ từ từ Excel/Notepad (hỗ trợ 2 cột tự sinh Pinyin hoặc 3–4 cột).

### 2. Bộ từ
- Gom từ vựng thành từng bài học hoặc chủ đề riêng để ôn tập.
- Khi tạo bộ mới hoặc quản lý bộ, có thể **Chọn từ có sẵn trong Kho từ vựng**, **Thêm thủ công** hoặc **Nhập hàng loạt**.
- Nút **Tải âm thanh offline** ngay trong từng bộ từ để lưu sẵn toàn bộ MP3 phát âm (từ, từng chữ đơn, câu ví dụ) trên máy (PC & Android).
- Gỡ từ khỏi bộ hoặc xóa bộ từ vẫn giữ nguyên dữ liệu gốc trong **Kho từ vựng**.

### 3. Trắc nghiệm
- Chọn đề từ 1 hoặc nhiều **Bộ từ**, hoặc lấy từ **Toàn bộ Kho từ vựng**.
- **10 chiều hỏi – đáp linh hoạt** giữa Chữ Hán, Pinyin và Nghĩa tiếng Việt (đặt **Hỗn hợp ngẫu nhiên** lên đầu mặc định).
- Câu hỏi bắt đầu từ **Chữ Hán** hoặc **Pinyin** có sẵn nút phát âm trước khi trả lời; câu hỏi bắt đầu từ **Nghĩa** chỉ hiện phát âm sau khi chọn đáp án.
- Đảo thứ tự câu hỏi theo thuật toán **Fisher-Yates** (không lặp thứ tự vòng trước), đảo vị trí 4 đáp án và ưu tiên đáp án nhiễu cùng số chữ Hán.
- Sau khi trả lời hiện giải thích đầy đủ kèm khối **Câu ví dụ (Chữ Hán + Pinyin tự động + Nghĩa tiếng Việt + nút nghe)**, mở xem nét chữ ngay và hỗ trợ **Ôn lại riêng các từ vừa sai**.

### 4. Tập viết
- Tra cứu trên toàn bộ Kho từ vựng & từ điển HSK tích hợp sẵn bằng **Chữ Hán**, **Pinyin** (có/không dấu) hoặc **Nghĩa tiếng Việt** kèm gợi ý trực tiếp và câu ví dụ minh họa.
- **Đóng gói sẵn 9.574 chữ Hán offline** (32 file nén gzip gọn nhẹ): xem nét và tập viết tức thì không cần mạng.
- Tự động tách từ ghép thành từng chữ đơn kèm Pinyin riêng; hỗ trợ **nghe từng chữ đơn** hoặc **nghe cả từ**.
- Xem nét tự động lặp liên tục (kèm Tạm dừng/Tiếp tục, Viết lại, Chạy từng nét, 3 tốc độ viết, tô màu bộ thủ, dải thứ tự nét `1 → N`) và chế độ **Tập viết tương tác** chấm từng nét.

### 5. Phát âm đồng bộ PC & Android + Cài đặt
- **Giọng đọc PC & Android giống hệt nhau:** Cả bản Windows `.exe` và Android `.apk` đều dùng chung nguồn MP3 `zh-CN` tự nhiên (Google TTS + dự phòng Youdao TTS) lưu cache cục bộ (thư mục đĩa trên PC / IndexedDB trên Android), dự phòng giọng hệ thống khi mất mạng với từ chưa cache.
- **Điều chỉnh tốc độ đọc (`0.4x` – `1.6x`)** đồng bộ toàn ứng dụng có giữ chuẩn 4 thanh điệu (`preservesPitch`).
- **Xử lý nút Quay lại trên Android:** Đóng modal → quay lại từ bài trắc nghiệm/chi tiết bộ → quay lại tab trước → bấm 2 lần ở màn hình gốc mới thoát app.
- **Sao lưu / Khôi phục (`.json`):** Chuyển toàn bộ Kho từ, Bộ từ và tiến độ học giữa PC và điện thoại.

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
├── electron/                       # Main process + Preload IPC (MP3 TTS, stroke buckets, translate)
├── android/                        # Dự án Capacitor Android (.apk)
├── scripts/                        # build-stroke-buckets.mjs (nén 9.574 chữ), build-native.mjs
└── src/
    ├── core/                       # Models, Interfaces, Back navigation, Shuffle, Pinyin & Search utils
    ├── services/                   # Dexie DB v2, Hybrid MP3 Audio, Stroke Loader, Auto-fill Dict, HSK Seed
    ├── modules/                    # library / decks / quiz / hanzi-writer / settings
    ├── shared/                     # Modal, SpeakButton
    └── App.tsx                     # Điều hướng chính (PC Sidebar, Mobile Bottom Nav & Android Back)
```

---

## Phát triển & Đóng gói

Yêu cầu: **Node.js >= 24** (cho Capacitor CLI v9) và **npm**.

```bash
# Cài đặt thư viện
npm install

# Chạy môi trường phát triển (tự tạo 32 bucket nét chữ offline + mở LAN)
npm run dev

# Build Web/PWA
npm run build

# Đóng gói Windows Portable (.exe -> thư mục release/)
npm run dist:win

# Đồng bộ bản build sang Android (cần Android SDK / JDK 21 nếu tự build APK local)
npm run android:sync
```

### Phát hành phiên bản mới lên GitHub Releases

```bash
# Build & phát hành cả Windows Portable (.exe) và Android (.apk)
git tag v1.3.0
git push origin v1.3.0

# Hoặc chỉ cập nhật riêng file Windows Portable (.exe) cho 1 Release có sẵn
git tag win-v1.3.0
git push origin win-v1.3.0
```

---

## Tài liệu kỹ thuật & Kinh nghiệm phát triển

Xem chi tiết kiến trúc, danh mục đầy đủ các tính năng lớn/nhỏ, tối ưu dung lượng và nhật ký xử lý sự cố thực tế tại [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md).
