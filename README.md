# TN HanziQuiz

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Windows-Portable_.EXE-0284c7?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Capacitor](https://img.shields.io/badge/Android-.APK-0d9488?logo=android&logoColor=white)](https://capacitorjs.com/)

Ứng dụng học từ vựng tiếng Trung và luyện viết chữ Hán chạy đa nền tảng (**Windows PC**, **Android** và **Web/PWA**). Dữ liệu lưu cục bộ trên thiết bị (Local-First), đóng gói sẵn **bộ từ điển chuẩn HSK 3.0 Cấp 1–4 (~3.200 từ)**, **9.574 chữ Hán nét viết offline** và **font giao diện offline**; chuyển dữ liệu giữa PC và điện thoại qua file/mã `.json`.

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
- Lưu trữ tập trung toàn bộ từ vựng (Chữ Hán, Pinyin, Nghĩa tiếng Việt, Hán Việt, câu ví dụ, nghĩa câu ví dụ, ghi chú).
- **Nghe phát âm trực tiếp cả từ lẫn câu ví dụ** ngay trên từng thẻ từ (kèm Pinyin tự động và bản dịch câu ví dụ).
- Tìm kiếm nhanh không phân biệt dấu theo **Chữ Hán**, **Pinyin** (`ni hao`, `peixun`) hoặc **Nghĩa tiếng Việt** (`dao tao`, `xin chao`), lọc theo bộ từ hoặc từ chưa gắn bộ.
- **Thêm từ thông minh chuẩn HSK 3.0 (Cấp 1–4):**
  - Gõ Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt ngay ở ô nhập để nhận gợi ý trực tiếp từ **~3.200 từ chuẩn HSK 3.0 (Cấp 1–4)** + Kho từ của bạn.
  - Chọn gợi ý hoặc bấm **Tự điền tất cả** để điền Pinyin, Nghĩa tiếng Việt, Hán Việt và tự động tìm thêm **Câu ví dụ + Bản dịch tiếng Việt** (khi có Internet qua Tatoeba + dịch tự động; mất mạng vẫn điền đầy đủ Pinyin & Nghĩa, hoặc nhập tay tự do mọi từ).
- **Nhập hàng loạt:** Dán nhanh danh sách 20+ từ từ Excel/Notepad (2 cột tự sinh Pinyin hoặc 3–4 cột).

### 2. Bộ từ
- Gom từ vựng thành từng bài học hoặc chủ đề; hỗ trợ **Chọn từ có sẵn trong Kho**, **Thêm thủ công** hoặc **Nhập hàng loạt**.
- Nghe trực tiếp cả từ vựng lẫn câu ví dụ ngay trong danh sách bộ từ.
- Nút **Tải âm thanh offline** để lưu sẵn toàn bộ MP3 phát âm (từ, từng chữ đơn, câu ví dụ) trên máy (PC & Android).
- Gỡ từ khỏi bộ hoặc xóa bộ vẫn bảo toàn từ gốc trong **Kho từ vựng**.

### 3. Trắc nghiệm
- Chọn đề từ 1/nhiều **Bộ từ** hoặc **Toàn bộ Kho từ vựng**.
- **10 chiều hỏi – đáp linh hoạt** giữa Chữ Hán, Pinyin và Nghĩa tiếng Việt (đặt **Hỗn hợp ngẫu nhiên** lên đầu mặc định).
- Câu hỏi bắt đầu từ **Chữ Hán** hoặc **Pinyin** có sẵn phát âm trước khi trả lời; câu hỏi bắt đầu từ **Nghĩa** chỉ hiện phát âm sau khi chọn đáp án.
- Đảo câu **Fisher-Yates** (tránh lặp thứ tự vòng trước), đảo 4 đáp án, đáp án nhiễu cùng số chữ Hán; sau khi trả lời hiện khối **Câu ví dụ (Chữ Hán + Pinyin + Nghĩa + nút nghe)**, mở xem nét chữ ngay và hỗ trợ **Ôn lại riêng các từ vừa sai**.

### 4. Tập viết
- Tra cứu toàn bộ Kho từ vựng & **~3.200 từ chuẩn HSK 3.0 (Cấp 1–4)** bằng Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt kèm gợi ý, nhãn cấp độ HSK và câu ví dụ minh họa.
- **Đóng gói sẵn 9.574 chữ Hán offline** (32 file nén gzip gọn nhẹ): xem nét và tập viết tức thì không cần mạng.
- Tách từ ghép thành từng chữ đơn kèm Pinyin riêng; hỗ trợ **nghe từng chữ đơn** hoặc **nghe cả từ**.
- Xem nét tự động lặp liên tục (Tạm dừng/Tiếp tục, Viết lại, Chạy từng nét, 3 tốc độ viết, tô màu bộ thủ, dải thứ tự nét `1 → N`) và chế độ **Tập viết tương tác** chấm từng nét.

### 5. Phát âm đồng bộ PC & Android + Sao lưu JSON
- **Giọng đọc PC & Android giống hệt nhau:** Cả Windows `.exe` và Android `.apk` dùng chung nguồn MP3 `zh-CN` chuẩn Phổ Thông (Google TTS + dự phòng Youdao TTS) lưu cache cục bộ (thư mục đĩa trên PC / IndexedDB trên Android), dự phòng giọng hệ thống khi mất mạng với từ chưa cache.
- **Tốc độ đọc `0.4x` – `1.6x`** đồng bộ toàn ứng dụng có giữ chuẩn 4 thanh điệu (`preservesPitch`).
- **Lưu & Chia sẻ JSON chuẩn trên Android:** Lưu file thật vào `Documents/TN_HanziQuiz/` và mở bảng Chia sẻ gốc (Zalo, Drive, Files...), kèm nút **Sao chép mã JSON** & **Dán mã JSON** để chuyển máy tức thì.
- **Nút Quay lại Android:** Đóng modal → thoát màn hình con → quay lại tab trước → nhấn 2 lần ở màn hình gốc mới thoát app.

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
├── .github/workflows/release.yml   # CI/CD build Portable .exe & Android .apk (hỗ trợ tag v*, win-v*, apk-v*)
├── electron/                       # Main process + Preload IPC (MP3 TTS, stroke/HSK gzip, Tatoeba, translate)
├── android/                        # Dự án Capacitor Android (.apk)
├── public/data/hsk3-1-4.json.gz    # Bộ từ điển chuẩn HSK 3.0 Cấp 1–4 tiếng Việt (59 KB)
├── scripts/                        # build-stroke-buckets.mjs (9.574 chữ), build-native.mjs
└── src/
    ├── core/                       # Models, Interfaces, Back navigation, Shuffle, Pinyin & Search utils
    ├── services/                   # Dexie v2, Hybrid MP3 Audio, Stroke Loader, HSK 3.0 + Tatoeba, Backup Transfer
    ├── modules/                    # library / decks / quiz / hanzi-writer / settings
    ├── shared/                     # Modal, SpeakButton
    └── App.tsx                     # Điều hướng PC Sidebar, Mobile Bottom Nav & Android Back
```

---

## Phát triển & Đóng gói

Yêu cầu: **Node.js >= 24** và **npm**.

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
# Phát hành cả Windows Portable (.exe) và Android (.apk)
git tag v1.4.0 && git push origin v1.4.0

# Cập nhật riêng bản Windows (.exe) hoặc riêng bản Android (.apk) vào Release có sẵn
git tag win-v1.4.0 && git push origin win-v1.4.0
git tag apk-v1.4.0 && git push origin apk-v1.4.0
```

---

## Tài liệu kỹ thuật & Kinh nghiệm phát triển

Xem chi tiết toàn bộ công nghệ, kiến trúc dữ liệu, danh mục tính năng đầy đủ và nhật ký 10 sự cố thực tế đã xử lý tại [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md).
