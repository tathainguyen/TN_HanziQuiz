# TN HanziQuiz

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Windows-Portable_.EXE-0284c7?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Capacitor](https://img.shields.io/badge/Android-.APK-0d9488?logo=android&logoColor=white)](https://capacitorjs.com/)

Ứng dụng học từ vựng tiếng Trung và luyện viết chữ Hán đa nền tảng cho **Windows PC (`.exe`)** và **Android (`.apk`)**. Dữ liệu lưu cục bộ trên thiết bị (Local-First), đóng gói đồng bộ **3.189 từ điển chuẩn HSK 3.0 Cấp 1–4 (kèm Loại từ)**, **9.574 chữ Hán nét viết offline** và **font giao diện offline**; chuyển dữ liệu giữa PC và điện thoại qua file/mã `.json`.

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
- Lưu trữ tập trung toàn bộ từ vựng (Chữ Hán, Pinyin, **Loại từ**, Nghĩa tiếng Việt, câu ví dụ, nghĩa câu ví dụ, ghi chú).
- **Nghe phát âm trực tiếp cả từ lẫn câu ví dụ** ngay trên từng thẻ từ (kèm Pinyin tự động và bản dịch câu ví dụ).
- Tìm kiếm nhanh không phân biệt dấu theo **Chữ Hán**, **Pinyin** (`ni hao`, `peixun`), **Nghĩa tiếng Việt** (`dao tao`, `xin chao`) hoặc **Loại từ** (`tro tu`, `dong tu`), lọc theo bộ từ hoặc từ chưa gắn bộ.
- **Thêm từ thông minh chuẩn HSK 3.0 (Cấp 1–4) đồng bộ 100% PC & Android:**
  - Gõ Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt ngay ở ô Chữ Hán để nhận gợi ý trực tiếp từ **3.189 từ chuẩn HSK 3.0 (Cấp 1–4)** + Kho từ của bạn.
  - Chọn gợi ý hoặc bấm **Tự điền tất cả** để điền Pinyin, **Loại từ** (`Danh từ`, `Động từ`, `Tính từ`, `Trợ từ`, `Lượng từ`...), Nghĩa tiếng Việt và tự động lấy **Câu ví dụ + Bản dịch tiếng Việt** (qua Tatoeba + dịch đa tầng Google Translate / MyMemory / dự phòng bản tiếng Anh).
  - Hỗ trợ chọn nhanh 12 loại từ chuẩn hoặc nhập tay tự do mọi trường.
- **Nhập & Xóa hàng loạt:** Dán nhanh danh sách 20+ từ từ Excel/Notepad (2 cột tự sinh Pinyin hoặc 3–4 cột), và chế độ **Xóa hàng loạt** chọn nhiều từ (hoặc chọn tất cả đang lọc) để dọn kho nhanh chóng.

### 2. Bộ từ
- Gom từ vựng thành từng bài học hoặc chủ đề; hỗ trợ **Chọn từ có sẵn trong Kho**, **Thêm thủ công** hoặc **Nhập hàng loạt**.
- Hiển thị đầy đủ Loại từ, ghi chú, câu ví dụ kèm nút loa nghe trực tiếp từng từ và từng câu ví dụ.
- Nút **Tải âm thanh offline** để lưu sẵn toàn bộ MP3 phát âm (từ, từng chữ đơn, câu ví dụ) trên máy (PC & Android).
- Gỡ từ khỏi bộ hoặc xóa bộ vẫn bảo toàn từ gốc trong **Kho từ vựng**.

### 3. Lật thẻ Flashcard (Học chữ Hán & SRS)
- Chọn học từ 1/nhiều **Bộ từ**, **Toàn bộ Kho từ vựng** hoặc lọc riêng **Chỉ từ cần ôn SRS** (chưa thuộc vững hoặc đến hạn ôn).
- **11 chiều lật thẻ linh hoạt** giữa Chữ Hán, Pinyin và Nghĩa (có sẵn **Hỗn hợp ngẫu nhiên** và chế độ chuyên luyện nhớ mặt chữ **Pinyin + Nghĩa → Hán**).
- Thẻ lật 3D mượt (không lóe đáp án khi chuyển thẻ), tự hiện nút nghe ở mặt trước khi có Hán/Pinyin (ẩn khi chỉ có Nghĩa), có nút **Gợi ý bộ thủ** (không lộ mặt chữ Hán) khi học chiều nhớ chữ; mặt sau hiện đầy đủ Hán – Pinyin – Loại từ – Nghĩa – **Chiết tự nhanh** – Câu ví dụ kèm nút loa và nút **Xem cách viết (W)**.
- Đánh giá **Đã thuộc / Chưa thuộc** (bấm nút, phím tắt PC `1`/`2`/`←`/`→`, hoặc vuốt trái/phải trên điện thoại), cập nhật tiến độ SRS và hỗ trợ **Lật lại riêng các thẻ chưa thuộc**.

### 4. Trắc nghiệm
- Chọn đề từ 1/nhiều **Bộ từ** hoặc **Toàn bộ Kho từ vựng**.
- **10 chiều hỏi – đáp linh hoạt** giữa Chữ Hán, Pinyin và Nghĩa tiếng Việt (đặt **Hỗn hợp ngẫu nhiên** lên đầu mặc định).
- Tùy chọn **Chỉ hiện nghĩa đáp án sau khi chọn**: với kiểu `Hán → Pinyin + Nghĩa`, `Pinyin → Hán + Nghĩa` (và Hỗn hợp), ẩn dòng nghĩa trên 4 đáp án trước khi chọn để tránh nhìn nghĩa đoán mò rồi tự hiện nghĩa ngay sau khi trả lời (các kiểu khác giữ nguyên).
- Câu hỏi bắt đầu từ **Chữ Hán** hoặc **Pinyin** có sẵn phát âm trước khi trả lời; câu hỏi bắt đầu từ **Nghĩa** chỉ hiện phát âm sau khi chọn đáp án.
- Đảo câu **Fisher-Yates** (tránh lặp thứ tự vòng trước), đảo 4 đáp án, đáp án nhiễu cùng số chữ Hán; sau khi trả lời hiện đầy đủ Loại từ, khối **Câu ví dụ (Chữ Hán + Pinyin + Nghĩa + nút nghe)**, mở xem nét chữ ngay và hỗ trợ **Ôn lại riêng các từ vừa sai**.

### 5. Tập viết, Giải mã Chiết tự & Học 60 Bộ thủ (HSK 1–3)
- **Tra cứu & Tập viết:** Tra cứu đồng bộ toàn bộ Kho từ vựng & **3.189 từ chuẩn HSK 3.0 (Cấp 1–4)** bằng Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt kèm gợi ý, Loại từ, cấp độ HSK và câu ví dụ minh họa; chọn nhanh **10 từ gần nhất trong Kho**.
- **Đóng gói sẵn 9.574 chữ Hán offline** (32 gói JSON thuần — không phụ thuộc `.gz` hay `DecompressionStream`): xem nét và tập viết tức thì không cần mạng trên cả PC và Android.
- **Giải mã & Chiết tự chữ Hán (offline 9.574 chữ):** Tự động phân tích **Hình thanh (Chỉ Ý + Chỉ Âm)** / **Hội ý** / **Tượng hình**, tách rõ bố cục & từng bộ thủ tiếng Việt, gợi ý **chữ cùng gốc âm/bộ thủ trong HSK 1–3** và hỗ trợ tự ghi **Mẹo liên tưởng cá nhân** theo từng chữ đơn (đồng bộ theo file sao lưu JSON).
- **Khu Học 60 Bộ thủ cốt lõi HSK 1–3:** Chia 6 nhóm chủ đề, tách riêng khỏi Kho từ vựng (không làm lẫn đề trắc nghiệm từ vựng), có đủ bảng tra cứu kèm chữ HSK minh họa, **Lật thẻ 3D bộ thủ**, **Trắc nghiệm bộ thủ** và lưu tiến độ Đã thuộc/Chưa thuộc theo file JSON.
- Tách từ ghép thành từng chữ đơn kèm Pinyin riêng; hỗ trợ **nghe từng chữ đơn** hoặc **nghe cả từ**; xem nét tự động lặp liên tục và chế độ **Tập viết tương tác** chấm từng nét.

### 6. Phát âm đồng bộ PC & Android + Sao lưu JSON
- **Giọng đọc PC & Android giống hệt nhau:** Cả Windows `.exe` và Android `.apk` dùng chung nguồn MP3 `zh-CN` chuẩn Phổ Thông (Google TTS + dự phòng Youdao TTS), kiểm tra đúng `Content-Type` âm thanh trước khi lưu cache cục bộ (thư mục đĩa trên PC / IndexedDB trên Android), dự phòng giọng hệ thống khi mất mạng với từ chưa cache.
- **Tốc độ đọc `0.4x` – `1.6x`** đồng bộ toàn ứng dụng có giữ chuẩn 4 thanh điệu (`preservesPitch`).
- **Lưu & Chia sẻ JSON chuẩn trên Android:** Lưu file thật vào `Documents/TN_HanziQuiz/` và mở bảng Chia sẻ gốc (Zalo, Drive, Files...), kèm nút **Sao chép mã JSON** & **Dán mã JSON** để chuyển máy tức thì.
- **Nút Quay lại Android:** Đóng modal → thoát màn hình con → quay lại tab trước → nhấn 2 lần ở màn hình gốc mới thoát app.

---

## Phím tắt trên PC (Trắc nghiệm & Lật thẻ)

| Phím | Trắc nghiệm | Lật thẻ Flashcard |
| :--- | :--- | :--- |
| `1`, `2`, `3`, `4` | Chọn đáp án A, B, C, D | `1` / `←` Chưa thuộc · `2` / `→` Đã thuộc (sau khi lật) |
| `Space` / `Enter` | Sang câu tiếp theo (sau khi trả lời) | Lật thẻ xem mặt sau / mặt trước |
| `A` | — | Nghe phát âm thẻ hiện tại |
| `W` | Mở xem cách viết & phát âm từng chữ | Mở xem cách viết & phát âm từng chữ |
| `Esc` | Đóng cửa sổ đang mở | Đóng cửa sổ đang mở |

---

## Cấu trúc mã nguồn

```text
├── .github/workflows/release.yml           # CI/CD build Portable .exe & Android .apk (tag v*, win-v*, apk-v*)
├── electron/                               # Main process + Preload IPC (MP3 TTS, stroke JSON, Tatoeba, translate)
├── android/                                # Dự án Capacitor Android (.apk)
├── scripts/                                # build-stroke-buckets.mjs (9.574 chữ JSON thuần), build-native.mjs
└── src/
    ├── core/                               # Models (kèm Loại từ), Interfaces, Back navigation, Shuffle, Pinyin & Search
    ├── services/
    │   ├── audio/                          # Hybrid MP3 Audio đồng bộ PC & Android
    │   ├── dictionary/                     # hsk3-1-4.json (3.189 từ + Loại từ nhúng thẳng), autoFillService (Tatoeba + dịch đa tầng)
    │   ├── hanzi/                          # strokeLoader.ts (32 file JSON thuần), hanziDecomposition.json (9.574 chữ), radicalsData.ts (60 bộ thủ)
    │   └── storage/                        # Dexie v2, IndexedDB repository, charStudyStore (mẹo nhớ & bộ thủ), Backup JSON + Android Share
    ├── modules/                            # library / decks / flashcard / quiz / hanzi-writer / settings
    ├── shared/                             # Modal, SpeakButton
    └── App.tsx                             # Điều hướng PC Sidebar, Mobile Bottom Nav & Android Back
```

---

## Phát triển & Đóng gói

Yêu cầu: **Node.js >= 24** và **npm**.

```bash
# Cài đặt thư viện
npm install

# Chạy môi trường phát triển giao diện (tự tạo 32 gói nét chữ JSON thuần)
npm run dev

# Chạy thử ứng dụng Electron PC local
npm run electron:start

# Đóng gói Windows Portable (.exe -> thư mục release/)
npm run dist:win

# Đồng bộ bản build sang Android (cần Android SDK / JDK 21 nếu tự build APK local)
npm run android:sync
```

### Phát hành phiên bản mới lên GitHub Releases

```bash
# Phát hành cả Windows Portable (.exe) và Android (.apk)
git tag v1.7.0 && git push origin v1.7.0

# Cập nhật riêng bản Windows (.exe) hoặc riêng bản Android (.apk) vào Release có sẵn
git tag win-v1.7.0 && git push origin win-v1.7.0
git tag apk-v1.7.0 && git push origin apk-v1.7.0
```

---

## Tài liệu kỹ thuật & Kinh nghiệm phát triển

Xem chi tiết toàn bộ công nghệ, kiến trúc dữ liệu, danh mục tính năng đầy đủ và nhật ký 12 sự cố thực tế đã xử lý tại [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md).
