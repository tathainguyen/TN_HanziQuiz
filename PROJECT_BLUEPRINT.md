# 📘 TN HanziQuiz — Hồ Sơ Kiến Trúc, Tính Năng, Tối Ưu & Bài Học Kinh Nghiệm

Tài liệu này ghi chép toàn diện mọi thứ bên trong dự án **TN HanziQuiz** — từ công nghệ, thư viện, kiến trúc dữ liệu, các tính năng lớn lẫn chi tiết UX nhỏ, cách tối ưu đóng gói cho tới **toàn bộ các lỗi thực tế đã gặp và cách xử lý dứt điểm** — để làm cẩm nang tham khảo khi xây dựng các ứng dụng đa nền tảng về sau.

---

## 1. Tổng quan & Triết lý thiết kế

- **Một mã nguồn — Ba nền tảng (Single Codebase, Multi-Platform):**
  - **Web / PWA:** Chạy trực tiếp trên trình duyệt PC & Mobile, hỗ trợ cài ra màn hình chính.
  - **Windows Desktop (`.exe`):** Đóng gói bản Portable chạy ngay bằng **Electron**.
  - **Android (`.apk`):** Đóng gói app cài đặt trực tiếp bằng **Capacitor**.
- **100% Local-First (Không Backend, không Database ngoài):**
  - Mọi dữ liệu lưu trực tiếp trên thiết bị bằng **IndexedDB** → mở lên dùng ngay, tốc độ tức thì, không phụ thuộc server hay đăng nhập.
  - Chuyển dữ liệu giữa PC ↔ Điện thoại bằng tính năng **Xuất / Nhập file `.json`** có gắn phiên bản schema (`schemaVersion`).
- **Kiến trúc mở (Modular + Adapter Pattern):**
  - Tách rời **Lõi nghiệp vụ (`core/`)**, **Tầng dịch vụ (`services/`)** và **Các module tính năng (`modules/`)** để thêm chức năng mới không xung đột code cũ.

---

## 2. Công nghệ, Công cụ & Thư viện sử dụng

### 2.1. Core Frontend & UI
| Công cụ / Thư viện | Phiên bản | Vai trò & Lý do lựa chọn |
| :--- | :--- | :--- |
| **React** | `19.1` | Xây dựng giao diện hướng thành phần, hỗ trợ hooks hiện đại. |
| **TypeScript** | `5.8` (`strict: true`) | Kiểm tra kiểu dữ liệu chặt chẽ, giảm lỗi runtime khi mở rộng nhiều module. |
| **Vite** | `6.3` | Bundler siêu nhanh (~2 giây build production), hỗ trợ HMR mượt. |
| **Tailwind CSS** | `4.1` (`@tailwindcss/vite`) | Styling nhanh, nhất quán bảng màu và responsive PC/Mobile, không cần config cồng kềnh. |
| **lucide-react** | `0.511` | Bộ icon vector nhẹ, sắc nét, tree-shaking tốt. |
| **Google Fonts** | `Be Vietnam Pro` + `Noto Serif SC` | `Be Vietnam Pro` hiển thị dấu tiếng Việt & Pinyin rõ nét; `Noto Serif SC` hiển thị chữ Hán chuẩn thư pháp dễ nhìn nét. |

### 2.2. Lưu trữ dữ liệu cục bộ
| Thư viện | Vai trò |
| :--- | :--- |
| **Dexie.js** (`dexie`) | Lớp bọc IndexedDB mạnh mẽ, hỗ trợ transaction, index, lưu hàng chục nghìn từ cực nhanh. |
| **dexie-react-hooks** | `useLiveQuery` tự động cập nhật UI theo thời gian thực mỗi khi IndexedDB thay đổi (không cần cài thêm Redux hay Zustand cho dữ liệu lưu trữ). |

### 2.3. Thư viện chuyên biệt cho Tiếng Trung
| Thư viện | Vai trò |
| :--- | :--- |
| **hanzi-writer** (`3.7`) | Hiển thị animation thứ tự nét vẽ chữ Hán dạng SVG, tô màu bộ thủ, và chế độ tập viết tương tác chấm đúng/sai từng nét (dựa trên bộ dữ liệu mở *Make Me a Hanzi* ~9.500 chữ). |
| **pinyin-pro** (`3.26`) | Tự động sinh Pinyin có dấu từ chữ Hán (dùng cho cả từ vựng, từng chữ đơn trong từ ghép, và Pinyin tự động cho câu ví dụ). |

### 2.4. Đóng gói đa nền tảng & Tự động hóa CI/CD
| Công cụ / Thư viện | Vai trò |
| :--- | :--- |
| **vite-plugin-pwa** | Sinh Service Worker & Web Manifest cho bản Web/PWA + cache dữ liệu nét chữ offline. |
| **electron** (`45`) + **electron-builder** (`26`) | Đóng gói thành file `TN-HanziQuiz-*-Portable.exe` cho Windows x64, cung cấp IPC đọc/ghi cache MP3 cục bộ. |
| **@capacitor/core**, **@capacitor/cli**, **@capacitor/android** (`9.2`) | Đóng gói thành dự án Android native (Gradle 9.8 / AGP 9.4 / Java 21) xuất file `.apk`. |
| **@capacitor-community/text-to-speech** (`9.0`) | Dùng bộ đọc giọng nói **Native Android TTS** (`zh-CN`) giúp phát âm tiếng Trung ổn định trên mọi điện thoại Android. |
| **@capacitor/app** (`9.0`) | Bắt sự kiện nút Quay lại (Back button / vuốt Back) của hệ điều hành Android. |
| **GitHub Actions** (`release.yml`) | Tự động build `.exe` (trên `windows-latest`) & `.apk` (trên `ubuntu-latest`) và phát hành trực tiếp lên **GitHub Releases** qua `softprops/action-gh-release@v2`. |

---

## 3. Cấu trúc mã nguồn & Kiến trúc dữ liệu

### 3.1. Cây thư mục
```text
├── .github/workflows/release.yml   # CI/CD tự động build Windows Portable .exe & Android .apk
├── electron/
│   ├── main.cjs                    # Main process Electron + IPC tải & cache MP3 tiếng Trung
│   └── preload.cjs                 # Cầu contextBridge an toàn (sandbox: true)
├── android/                        # Dự án native Android do Capacitor quản lý
├── build/icon.png                  # Icon ứng dụng 512x512
├── scripts/build-native.mjs        # Script build Vite với BUILD_TARGET=native (base: './', tắt PWA)
└── src/
    ├── core/                       # LÕI THUẦN TYPESCRIPT (không phụ thuộc UI)
    │   ├── interfaces/             # IVocabRepository, IAudioProvider, StudyModeDescriptor
    │   ├── models/                 # Schema Deck, VocabItem, QuizConfig, QuizDirectionMode
    │   ├── navigation/             # Ngăn xếp nút Quay lại (backNavigation.ts)
    │   └── utils/                  # Fisher-Yates shuffle, tìm kiếm không dấu, chuyển dấu Pinyin, bulk parser
    ├── services/                   # TẦNG DỊCH VỤ (Adapter Pattern)
    │   ├── audio/                  # HybridAudioProvider (Android Native / Electron IPC MP3 / Web Speech)
    │   ├── seed/                   # Bộ mẫu 20 từ HSK 1 (kèm nghĩa ví dụ) + Từ điển gợi ý 120 từ HSK
    │   └── storage/                # Dexie DB + IndexedDbVocabRepository (CRUD, Backup/Restore JSON)
    ├── modules/                    # CÁC MODULE TÍNH NĂNG ĐỘC LẬP
    │   ├── library/                # Tab 1: Kho từ vựng dùng chung
    │   ├── decks/                  # Tab 2: Quản lý Bộ từ + Modal thêm/sửa/nhập hàng loạt/chọn từ Kho
    │   ├── quiz/                   # Tab 3: Engine sinh đề trắc nghiệm + giao diện làm bài & tổng kết
    │   ├── hanzi-writer/           # Tab 4: Tra cứu & Tập viết + Modal xem nét nhúng toàn app
    │   └── settings/               # Tab 5: Tốc độ đọc, Sao lưu/Khôi phục JSON, thống kê, hướng dẫn PWA
    ├── shared/                     # Component tái sử dụng (Modal, SpeakButton)
    └── App.tsx                     # Shell giao diện PC Sidebar / Mobile Bottom Nav + Android Back listener
```

### 3.2. Thiết kế Schema dữ liệu thông minh & Tương thích ngược
- **Liên kết nhiều–nhiều (Kho từ vựng ↔ Bộ từ) không gây trùng lặp & không cần migrate DB phức tạp:**
  - Mỗi `VocabItem` giữ `deckId: string` (tương thích bản cũ) kèm `deckIds?: string[]` (danh sách các bộ chứa từ này).
  - Mọi thao tác đọc đều đi qua helper `getVocabDeckIds(item)` → **1 từ duy nhất trong Kho có thể thuộc 0, 1 hoặc nhiều Bộ từ**, sửa từ ở 1 nơi tự động cập nhật ở mọi nơi, và file JSON sao lưu từ bản cũ vẫn nhập lại bình thường không lỗi.
  - Gỡ từ khỏi 1 Bộ từ hoặc xóa 1 Bộ từ **chỉ gỡ liên kết**, giữ nguyên từ gốc an toàn trong Kho từ vựng.
- **Chừa sẵn trường mở rộng tương lai:**
  - `meta`: `{ sinoVietnamese?, example?, examplePinyin?, exampleMeaning?, notes?, tags[] }`.
  - `progress`: `{ correctCount, wrongCount, streak, lastReviewedAt?, nextReviewAt?, easeFactor }` — sẵn sàng cho thuật toán ôn tập ngắt quãng (SRS kiểu Anki).
  - `deletedAt`: chuẩn bị sẵn cơ chế soft-delete nếu sau này muốn đồng bộ nhiều thiết bị.
- **Seed bất biến (Idempotent) & Backfill không phá dữ liệu:**
  - Bộ từ mẫu HSK 1 dùng ID cố định (`starter-deck-hsk1`, `starter-word-hsk1-1..20`) kết hợp `put`/`bulkPut` và singleton promise guard để tuyệt đối không tạo trùng dữ liệu.
  - Khi bổ sung thêm `exampleMeaning` ở bản v1.2.0, hàm `backfillStarterExampleMeanings()` tự động điền nghĩa ví dụ cho dữ liệu cũ mà không đụng tới lịch sử đúng/sai hay từ người dùng tự thêm.

---

## 4. Danh mục đầy đủ các Tính năng (Từ Lớn đến Cỏn Con)

### 4.1. Tab 1 — Kho từ vựng (`LibraryView`)
- Lưu trữ tập trung toàn bộ từ vựng trong app, đếm tổng số từ.
- **Tìm kiếm nhanh đa ngôn ngữ & không phân biệt dấu (`matchesVocabQuery`):**
  - Chuẩn hóa dấu tiếng Việt (`học tập` → `hoc tap`, `đ` → `d`), bỏ dấu thanh Pinyin (`nǐ hǎo` → `ni hao`) và hỗ trợ gõ liền không cách (`nihao`, `xuexi`).
  - Tìm khớp đồng thời trên 4 trường: Chữ Hán, Pinyin, Nghĩa tiếng Việt và Hán Việt.
- Lọc nhanh theo: *Tất cả bộ từ*, *Chưa gắn bộ nào*, hoặc *từng Bộ từ cụ thể*.
- **Thêm / Sửa từ thông minh (`VocabFormModal`):**
  - Gõ Chữ Hán → tự động gợi ý điền Pinyin (hoặc bấm nút *Tự điền*).
  - Gõ thanh điệu bằng số (`ni3 hao3`, `lv4 cha2`, `lu:4`) → tự đổi ngay thành dấu chuẩn (`nǐ hǎo`, `lǜ chá`) theo đúng quy tắc đặt dấu Pinyin (`a/e` ưu tiên → `ou` đặt trên `o` → nguyên âm cuối).
  - Cho phép gắn trực tiếp vào 0, 1 hoặc nhiều Bộ từ ngay lúc tạo/sửa.
  - Có ô nhập **Câu ví dụ (Chữ Hán)** kèm preview **Pinyin tự động** ngay bên dưới và ô **Nghĩa câu ví dụ**.
- **Nhập hàng loạt 20+ từ cùng lúc (`BulkImportModal`):**
  - Dán thẳng từ Excel, Google Sheets hoặc Notepad; tự nhận dấu phân cách (`Tab`, `|`, `;`, ` - `, `,`).
  - Tự bỏ qua dòng tiêu đề (`Hanzi`, `Chữ Hán`, ...).
  - Hỗ trợ cả **2 cột (`Chữ Hán | Nghĩa`)** (tự động sinh Pinyin) lẫn **3–4 cột (`Chữ Hán | Pinyin | Nghĩa | Hán Việt`)**, kèm bảng xem trước trực tiếp trước khi bấm nhập.
- Trên mỗi thẻ từ: hiển thị nút nghe phát âm, nút **Viết** (mở xem nét & tập viết), badge các Bộ từ đang chứa, tỷ lệ % trả lời đúng, nút Sửa / Xóa vĩnh viễn.
- Có sẵn bộ chọn nhanh tốc độ đọc ngay trên thanh công cụ.

### 4.2. Tab 2 — Bộ từ (`DecksView`)
- Tạo / sửa / xóa bộ từ với bảng 8 sắc màu xanh/lạnh dịu mắt; thanh tiến độ hiển thị % từ đã thuộc tốt (`streak >= 2`).
- **Tùy chọn hành động ngay khi tạo bộ mới (`DeckModal`):**
  - *Chọn từ Kho từ vựng* (mặc định nếu Kho đang có từ)
  - *Thêm từ thủ công*
  - *Nhập hàng loạt*
  - *Tạo bộ trống trước*
- **Modal Chọn từ từ Kho (`PickFromLibraryModal`):**
  - Tìm kiếm không dấu trong toàn bộ Kho, tự đánh dấu mờ các từ *Đã có trong bộ* (không cho chọn trùng), có nút *Chọn tất cả kết quả* & *Bỏ chọn*, thêm hàng loạt vào bộ trong 1 cú bấm.
- Trong chi tiết bộ từ: nút **Làm trắc nghiệm**, **Chọn từ Kho**, **Nhập hàng loạt**, **Thêm thủ công**, tìm kiếm trong bộ, bộ chọn tốc độ đọc và nút **Gỡ khỏi bộ** (giữ từ lại trong Kho).

### 4.3. Tab 3 — Trắc nghiệm (`QuizView` + `quizEngine.ts`)
- **Chọn nguồn đề linh hoạt:** Chọn 1 bộ, gộp nhiều bộ, hoặc chọn **Toàn bộ Kho từ vựng**.
- **10 chế độ hỏi – đáp:**
  - Đặt **Hỗn hợp ngẫu nhiên (Đề xuất)** ở vị trí đầu tiên và chọn sẵn mặc định (mỗi câu random chiều hỏi để tránh học lệch).
  - 3 kiểu bắt đầu từ Chữ Hán (`Hán → Pinyin + Nghĩa`, `Hán → Pinyin`, `Hán → Nghĩa`).
  - 3 kiểu bắt đầu từ Pinyin (`Pinyin → Hán`, `Pinyin → Hán + Nghĩa`, `Pinyin → Nghĩa`).
  - 3 kiểu bắt đầu từ Nghĩa (`Nghĩa → Hán`, `Nghĩa → Pinyin`, `Nghĩa → Hán + Pinyin`).
- **Chống học vẹt chuẩn toán học:**
  - Đảo thứ tự câu hỏi bằng **Fisher-Yates Shuffle** (đảm bảo phân phối đều 100%, không dùng `sort(() => Math.random() - 0.5)` bị lệch).
  - Hàm `shuffleAvoidingPreviousOrder` đảm bảo khi bấm *Làm lại* sẽ **không lặp lại thứ tự cũ**.
  - Đảo ngẫu nhiên vị trí 4 đáp án A/B/C/D.
  - **Đáp án nhiễu thông minh (Smart Distractors):** Loại trùng nội dung hiển thị (theo `signature` của format đáp án) và ưu tiên chọn đáp án nhiễu có **cùng số lượng chữ Hán** để tránh đoán mò theo độ dài từ.
  - Tùy chọn số lượng câu muốn làm (`Tất cả`, `10`, `20`, `30`).
- **Phát âm thông minh theo ngữ cảnh câu hỏi:**
  - Bắt đầu từ **Chữ Hán** hoặc **Pinyin**: hiện sẵn nút **Nghe phát âm** + nút đổi tốc độ ngay trước khi trả lời.
  - Bắt đầu từ **Nghĩa tiếng Việt**: ẩn nút nghe trước khi chọn (tránh lộ phát âm), chỉ hiện sau khi đã trả lời.
- **Phản hồi tức thì & Hộp Câu ví dụ sau khi trả lời:**
  - Tô xanh ngọc đáp án đúng, đỏ hoa hồng dịu đáp án sai; cập nhật thống kê đúng/sai vào IndexedDB.
  - Hiện đầy đủ thông tin từ (`Chữ Hán` + `Pinyin` + `Nghĩa` + `Hán Việt`) + nút **Xem cách viết (W)**.
  - Hiện khối **Câu ví dụ** gồm **Chữ Hán câu ví dụ + Pinyin tự động + Nghĩa tiếng Việt + nút loa nghe cả câu ví dụ**.
- **Phím tắt PC tăng tốc ôn tập:** `1`–`4` chọn A/B/C/D, `Enter`/`Space` sang câu tiếp theo, `W` mở xem nét chữ, `Esc` đóng modal.
- **Màn hình Tổng kết:** Hiển thị số câu đúng/sai, tỷ lệ %, thời gian làm bài, danh sách các từ sai (có nút nghe & xem nét từng từ), nút **Ôn lại riêng các từ vừa sai**, và nút **Làm lại (Đảo thứ tự mới)**.

### 4.4. Tab 4 — Tra cứu & Tập viết chữ Hán kiểu Hanzii (`WritingLabView` + `HanziWriterPanel`)
- **Tìm kiếm đa ngôn ngữ kèm gợi ý trực tiếp kiểu Hanzii:**
  - Nhập Chữ Hán, Pinyin (có/không dấu/viết liền) hoặc Nghĩa tiếng Việt → hiện dropdown gợi ý tức thì (ưu tiên kết quả *Trong kho* trước, sau đó bổ sung từ *Từ điển gợi ý HSK ~120 từ offline*).
  - Dán bất kỳ chữ Hán lạ nào không có trong gợi ý → nhấn Enter vẫn tra được nét viết ngay (tự sinh Pinyin).
- **Tách từng chữ đơn & Phát âm kép:**
  - Từ ghép (vd `学习`) tự động tách thành các thẻ chữ đơn kèm Pinyin riêng (`学 xué`, `习 xí`).
  - Có 2 nút loa tách biệt: **Nghe chữ đang chọn** (vd `Nghe chữ "学" (xué)`) và **Nghe cả từ** (vd `Nghe cả từ "学习"`), kèm nút đổi nhanh tốc độ đọc.
- **Chế độ Xem cách viết (Watch):**
  - Khung ô chữ Mễ (`米字格`) vẽ bằng CSS gradient sắc nét.
  - **Tự động lặp lại liên tục** (mặc định bật, nghỉ 950ms sau khi hoàn thành trọn chữ rồi tự viết lại từ nét 1).
  - Bộ điều khiển: *Tạm dừng / Tiếp tục*, *Viết lại*, công tắc *Tự động lặp liên tục*, *Xóa khung*, *Từng nét (step-by-step)*, 3 mức tốc độ (`0.5x`, `1x`, `1.8x`), bật/tắt *Nét mờ*, bật/tắt *Tô màu bộ thủ* (xanh biển).
  - **Dải minh họa thứ tự từng nét (`1 → N`)** dạng SVG thu nhỏ giống hệt Hanzii (nét hiện tại tô xanh biển, nét đã viết màu đậm, nét chưa viết màu nhạt).
- **Chế độ Tập viết theo nét (Practice):**
  - Vẽ trực tiếp bằng chuột (PC) hoặc ngón tay (Mobile), chấm đúng/sai từng nét theo đúng chiều & thứ tự chuẩn, nháy gợi ý sau 2 lần vẽ sai, đếm số nét đã viết & số lỗi, tự gợi ý chuyển sang chữ tiếp theo trong từ ghép khi hoàn thành.
- **Cache nét chữ offline:** Dữ liệu nét vẽ sau khi tải 1 lần từ CDN được lưu vào `localStorage` để lần sau mở tức thì và hoạt động cả khi mất mạng.

### 4.5. Hệ thống Âm thanh đa nền tảng (`HybridAudioProvider`)
- **Tự động chọn động cơ phát âm tốt nhất cho từng nền tảng:**
  1. **Android `.apk`:** Dùng **Native Android TTS** (`@capacitor-community/text-to-speech`, `lang: 'zh-CN'`) + khai báo `<queries>` `TTS_SERVICE` trong `AndroidManifest.xml` (bắt buộc cho Android 11+).
  2. **Windows PC `.exe` (Electron):** Dùng cầu IPC `window.electronTTS.fetchChineseAudio()` → Electron main process tải MP3 chuẩn `zh-CN` (ưu tiên Google TTS, tự dự phòng Youdao TTS) và **lưu cache file `.mp3` trong `userData/tts-cache`** → phát bằng HTML5 `<audio>` với `playbackRate` và `preservesPitch = true` (giữ chuẩn 4 thanh điệu khi nghe chậm/nhanh).
  3. **Web Browser:** Dùng `window.speechSynthesis` ưu tiên giọng `zh-CN`.
- **Đồng bộ tốc độ đọc toàn app (`0.4x` – `1.6x`):** Lưu bền vững trong `localStorage`, đồng bộ tức thì qua pub/sub hook `useSpeechRate()`, chống phát chồng tiếng bằng `speakToken` khi bấm liên tiếp nhiều nút loa.

### 4.6. Tab 5 — Cài đặt & Dữ liệu (`SettingsView`)
- Thống kê nhanh: tổng Bộ từ, tổng số từ, tổng lượt trả lời.
- **Chỉnh tốc độ đọc:** Thanh trượt mịn `0.4x`–`1.6x`, 5 nút preset (`0.5x`, `0.75x`, `0.9x`, `1.15x`, `1.4x`) và nút **Nghe thử**.
- **Sao lưu & Chuyển máy PC ↔ Điện thoại:** Xuất file `.json` (tên tự gắn ngày `tn-hanziquiz-backup-YYYY-MM-DD.json`) và Nhập file `.json` theo chế độ gộp (`merge`) an toàn.
- Hướng dẫn cài PWA trên điện thoại & máy tính + danh sách kiến trúc module.

---

## 5. Tối ưu Trải nghiệm Người dùng (UX & UI)

1. **Hệ màu khoa học chống mỏi mắt (Ocean Calm — tỷ lệ 60 / 30 / 10):**
   - **60% Nền sương xanh trung tính (`#f3f7fb` + `slate`):** Loại bỏ hoàn toàn cảm giác chói gắt khi nhìn lâu như tông đỏ/trắng tinh ban đầu.
   - **30% Xanh biển chủ đạo (`sky-600` / `sky-700`):** Dùng cho hành động chính, Pinyin, bộ thủ và khung chữ Mễ.
   - **10% Màu ngữ nghĩa chức năng:** Chỉ giữ xanh ngọc (`emerald`) cho đúng/thuộc và đỏ hoa hồng dịu (`rose`) cho sai/nút xóa.
2. **Bố cục chuẩn cho 2 thiết bị:**
   - **PC (`md+`):** Sidebar trái cố định + nội dung căn giữa rộng thoáng (`max-w-5xl`) + hỗ trợ phím tắt bàn phím.
   - **Mobile (`< md`):** Top header gọn + 5-tab Bottom Navigation cố định có `pb-safe` (tránh đè thanh điều hướng đáy iOS/Android) + Modal dạng bottom-sheet `max-h-[90dvh]`.
3. **Nút Quay lại chuẩn Android (`backNavigation.ts`):**
   - Dùng cơ chế ngăn xếp theo độ ưu tiên (`priority: 100` Modal → `50` Màn hình con như đang làm trắc nghiệm / chi tiết bộ từ → `10` Lịch sử tab).
   - Ở màn hình gốc mới hiện toast *"Nhấn quay lại lần nữa để thoát ứng dụng"* (double-back trong 2 giây) tránh lỡ tay thoát app.
4. **Cảm ứng cuộn trang mượt trên Mobile:**
   - Khóa cuộn nền (`document.body.style.overflow = 'hidden'`) có bộ đếm `activeModalCount` khi mở Modal + bật `overscroll-contain touch-pan-y` bên trong Modal.
   - Ở chế độ *Xem cách viết*, khung chữ Hán dùng `touch-pan-y` + `pointer-events-none` để vuốt lên xuống ở bất kỳ vị trí nào cũng cuộn trang mượt; chỉ bật `touch-none` trên đúng ô vẽ khi sang chế độ *Tập viết theo nét* + thu gọn ô vẽ còn `200–220px` trên màn hình nhỏ để chừa lề cuộn hai bên.

---

## 6. Tối ưu Đóng gói, Dung lượng & CI/CD

1. **Tách chế độ build Web vs Native (`vite.config.ts` & `scripts/build-native.mjs`):**
   - Web/PWA (`npm run build`): `base: '/'` + bật `VitePWA`.
   - Native Electron/Capacitor (`BUILD_TARGET=native`): `base: './'` (bắt buộc để Electron `loadFile('dist/index.html')` tìm thấy assets) và **tắt `VitePWA`** để tránh Service Worker cache nhầm bundle nội bộ.
2. **Tối ưu dung lượng Windows `.exe` an toàn (không ảnh hưởng runtime):**
   - Bỏ bản cài đặt NSIS Setup, chỉ đóng gói 1 bản **Portable (`.exe`)** duy nhất.
   - `"electronLanguages": ["en-US", "vi", "zh-CN"]` — loại bỏ >50 gói ngôn ngữ Chromium không dùng đến.
   - `"!node_modules/**/*"` trong `build.files` — do Vite đã bundle 100% mã frontend vào `dist/` còn `electron/main.cjs` chỉ dùng API sẵn có của Node (`node:fs`, `node:crypto`, `node:path`) nên loại bỏ toàn bộ `node_modules` thừa khỏi `app.asar`.
   - **Kết quả:** Giảm tổng dung lượng upload Windows từ **~227 MB (2 file)** xuống còn **~98.5 MB (1 file)** và giảm hơn 50% thời gian đóng gói (~2 phút 27 giây).
3. **Đóng gói Android `.apk` không cần cấu hình Secrets phức tạp:**
   - Tắt ProGuard (`minifyEnabled false`) để tránh làm hỏng reflection của Capacitor plugins (APK vẫn rất gọn ~5 MB).
   - Gán `signingConfig signingConfigs.debug` cho `buildTypes.release` để `./gradlew assembleRelease` xuất thẳng file `.apk` đã ký, cài trực tiếp được trên mọi máy Android.
4. **GitHub Actions đa chế độ (`.github/workflows/release.yml`):**
   - Đẩy tag `v*` (vd `v1.2.0`): tự build song song cả Windows Portable `.exe` & Android `.apk` và tạo Release mới.
   - Đẩy tag `win-v*` (vd `win-v1.1.0`): **chỉ build lại bản Windows `.exe`**, tự cắt tiền tố `win-` để cập nhật đè đúng file `.exe` trong Release cũ mà **giữ nguyên file `.apk`** đang chạy ổn.
   - Hỗ trợ chạy thủ công (`workflow_dispatch`) với lựa chọn `platform: both | windows | android`.

---

## 7. Nhật ký Sự cố Thực tế & Bài học Kinh nghiệm (Post-Mortem)

Đây là **7 sự cố có thật** gặp trong quá trình làm dự án này — lưu lại để lần sau tránh ngay từ đầu:

| # | Sự cố gặp phải | Nguyên nhân gốc rễ | Cách xử lý triệt để |
| :-: | :--- | :--- | :--- |
| **1** | Mở lần đầu bị tạo trùng **2 bộ HSK 1 giống hệt nhau** | React 19 `<StrictMode>` gọi `useEffect` 2 lần song song ở dev mode; hàm seed async chạy đua trước khi kịp ghi cờ `localStorage`. | Dùng **singleton promise guard** (`this.seedPromise`) + **ID cố định** (`starter-deck-hsk1`, `starter-word-hsk1-1..20`) + `db.put`/`bulkPut` (idempotent 100%). |
| **2** | Chớp nhanh dòng *"Chưa có bộ từ nào"* khi chuyển tab Trắc nghiệm | `useLiveQuery` trả về `undefined` lúc đang đọc IndexedDB, nhưng điều kiện viết gộp `!decks \|\| decks.length === 0`. | Luôn tách riêng `decks === undefined` (hiện trạng thái đang tải) với `decks.length === 0` (thật sự trống). |
| **3** | Vừa mở Xem cách viết thì chữ **lặp mãi nét 1**, đổi chữ khác rồi quay lại mới hết | Hai `useEffect` cùng gọi `startAnimationCycle` trong 1 lượt render (trước khi state `isPlaying` kịp cập nhật) + callback `onComplete` cũ của `hanzi-writer` không bị hủy khi ngắt animation. | Xóa `useEffect` thừa (xử lý bật/tắt lặp ngay trong handler click) và dùng bộ đếm **`animTokenRef`** để hủy sạch mọi callback `onComplete` cũ. |
| **4** | Trên điện thoại, phần Xem/Tập viết **không kéo xuống xem phía dưới được** | Gắn cứng `touch-none` lên khung ô chữ Mễ kể cả khi chỉ đang *Xem nét* (chiếm gần hết màn hình) + Modal không khóa cuộn nền và thiếu `overscroll-contain`. | Chỉ gắn `touch-none` khi `mode === 'practice'`; khi `mode === 'watch'` dùng `touch-pan-y` + `pointer-events-none`; khóa `body` overflow + bật `overscroll-contain touch-pan-y` trong Modal. |
| **5** | Bản Windows PC `.exe` bấm loa **không ra tiếng** (trong khi Chrome và Android APK vẫn đọc bình thường) | Windows mặc định chỉ có giọng SAPI `en-US` (David/Zira), không cài gói tiếng Trung `zh-CN`; Chrome tự gọi giọng Google online còn Electron không có. | Tạo cầu Electron IPC (`preload.cjs` + `main.cjs`) tải MP3 `zh-CN` (Google TTS + dự phòng Youdao TTS), lưu cache đĩa `tts-cache` và phát bằng `<audio>` có `preservesPitch = true`. |
| **6** | `electron-builder` báo lỗi `macro target is not defined` khi đặt `TN-HanziQuiz-${version}-${target}.${ext}` | `${target}` không phải macro hợp lệ của `electron-builder` ở cấp `win.artifactName`. | Đặt `artifactName` riêng trong từng block target (`portable.artifactName`, `nsis.artifactName`). |
| **7** | GitHub Actions build Android `.apk` lỗi 2 lần liên tiếp | **(a)** `android-actions/setup-android@v3` gọi `sdkmanager tools` (gói `tools` cũ đã bị Google xóa). **(b)** Capacitor CLI v9 yêu cầu `Node.js >= 24` nhưng workflow đang khai báo `node-version: 22`. | **(a)** Bỏ `setup-android@v3`, dùng trực tiếp `sdkmanager` cài sẵn trên `ubuntu-latest` để chấp nhận license. **(b)** Nâng `node-version: 24` + tăng `org.gradle.jvmargs=-Xmx2048m`. |

---

## 8. Checklist nhanh khi bắt đầu một dự án App tương tự về sau

1. **Chốt mô hình dữ liệu trước khi code UI:** Nếu app cá nhân không cần chia sẻ trực tuyến, **Local-First (IndexedDB) + Export/Import JSON** là nhanh, rẻ, bền và dễ dùng nhất.
2. **Thiết kế liên kết dữ liệu mềm dẻo ngay từ đầu:** Dùng mảng quan hệ (`deckIds[]`) thay vì 1 khóa ngoại cứng (`deckId`) nếu 1 đối tượng có khả năng nằm ở nhiều nhóm.
3. **Seed dữ liệu mẫu phải luôn idempotent:** Dùng ID cố định + `put` + promise guard để sống sót qua React StrictMode và mở nhiều tab.
4. **Kiểm tra khả năng OS ngay từ sớm cho tính năng đặc thù (Audio/TTS, File, Back button):**
   - Đừng mặc định `window.speechSynthesis` chạy giống nhau giữa Chrome và Electron Windows.
   - Đừng quên cài `@capacitor/app` để xử lý nút Back trên Android (nếu không bấm Back sẽ văng thẳng ra màn hình chính).
5. **Tách quyền kiểm soát cảm ứng (`touch-action`) trên Mobile:** Không bao giờ để `touch-none` trên vùng lớn không cần vẽ; luôn khóa cuộn nền + `overscroll-contain` cho Modal.
6. **Build thử bản đóng gói cục bộ (`dist:win`, `android:sync`) và kiểm thử trên cả kích thước Mobile (`390×844`)** trước khi đẩy tag Release.
7. **Tối ưu dung lượng một cách an toàn:** Chỉ bỏ những thứ chắc chắn thừa (ngôn ngữ Chromium không dùng, `node_modules` đã được Vite bundle sẵn) — không dùng các cờ tối ưu dễ phá plugin (như bật ProGuard bừa bãi cho Capacitor).
