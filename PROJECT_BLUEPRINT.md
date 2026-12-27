# 📘 TN HanziQuiz — Hồ Sơ Kiến Trúc, Tính Năng, Tối Ưu & Bài Học Kinh Nghiệm

Tài liệu ghi chép toàn diện mọi chi tiết bên trong dự án **TN HanziQuiz (v1.7.0)** — từ công nghệ, thư viện, kiến trúc dữ liệu, các tính năng lớn đến từng chi tiết UX nhỏ, cách tối ưu đóng gói cho tới **toàn bộ các sự cố thực tế đã gặp và cách xử lý dứt điểm** — dùng làm tài liệu tham khảo cho các dự án ứng dụng đa nền tảng về sau.

---

## 1. Tổng quan & Triết lý thiết kế

- **Một mã nguồn — Hai nền tảng đích (Single Codebase: Windows PC & Android):**
  - **Windows Desktop (`.exe`):** Bản Portable chạy ngay không cần cài đặt, đóng gói bằng **Electron**.
  - **Android (`.apk`):** Bản cài đặt trực tiếp trên điện thoại, đóng gói bằng **Capacitor**.
  - *(Dự án tập trung hoàn toàn vào 2 nền tảng app cài đặt thực tế là PC `.exe` và Android `.apk`, bỏ hẳn bản Web/PWA để tránh phân mảnh và giữ hành vi 2 máy đồng bộ 100%.)*
- **Local-First kết hợp dữ liệu Offline JSON thuần (Zero-Gzip Reliability):**
  - Không cần Backend hay Database ngoài; dữ liệu từ vựng lưu bằng **IndexedDB (Dexie)**, chuyển dữ liệu PC ↔ điện thoại bằng **Xuất / Nhập file `.json`** hoặc **Sao chép / Dán mã JSON**.
  - Đóng gói sẵn **font giao diện (`Be Vietnam Pro`)**, **3.189 từ HSK 3.0 Cấp 1–4 kèm Loại từ** (nhúng trực tiếp JSON thuần trong bundle) và **9.574 chữ nét viết Hán tự** (32 file JSON thuần, APK/EXE tự nén lại khi đóng gói) → không phụ thuộc `.gz` hay `DecompressionStream`, bảo đảm PC và Android chạy giống hệt nhau 100%.
- **Kiến trúc mở (Modular + Adapter Pattern):**
  - Tách biệt hoàn toàn `core/` (nghiệp vụ thuần TS), `services/` (lưu trữ, âm thanh, từ điển, nét chữ) và `modules/` (5 tab tính năng độc lập).

---

## 2. Công nghệ, Công cụ & Thư viện sử dụng

### 2.1. Core Frontend & UI
| Công cụ / Thư viện | Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **React** | `19.1` | Giao diện thành phần. |
| **TypeScript** | `5.8` (`strict: true`) | Kiểm tra kiểu dữ liệu nghiêm ngặt. |
| **Vite** | `6.3` | Bundler tốc độ cao (~2s build production cho Electron & Capacitor). |
| **Tailwind CSS** | `4.1` (`@tailwindcss/vite`) | Styling đồng nhất và responsive PC/Mobile. |
| **@fontsource/be-vietnam-pro** | `5.x` | Đóng gói sẵn font `Be Vietnam Pro` (400–800) offline không phụ thuộc Google Fonts. |
| **lucide-react** | `0.511` | Bộ icon vector nhẹ. |

### 2.2. Lưu trữ cục bộ
| Thư viện | Vai trò |
| :--- | :--- |
| **Dexie.js** (`dexie`) + **dexie-react-hooks** | Bọc IndexedDB với Schema v2 gồm 3 bảng: `decks`, `vocabs`, và `audioCache` (lưu MP3 phát âm offline trên Android); `useLiveQuery` tự động cập nhật UI theo thời gian thực. |

### 2.3. Thư viện chuyên biệt cho Tiếng Trung
| Thư viện | Vai trò |
| :--- | :--- |
| **hanzi-writer** (`3.7`) + **hanzi-writer-data** *(devDep)* | Animation nét chữ & tập viết chấm nét. Bộ `hanzi-writer-data` (9.574 chữ) được script `build-stroke-buckets.mjs` chia thành **32 file JSON thuần (`b00.json`..`b31.json`, ~940 KB/file)** tự động khi build; gói `.apk` (ZIP) và `.exe` (7z) tự động nén gọn lại chỉ còn ~12 MB mà không gặp lỗi `.gz` của `aapt2` Android. |
| **pinyin-pro** (`3.26`) | Tự động sinh Pinyin có dấu từ bất kỳ chữ Hán, từ ghép hay câu ví dụ nào hoàn toàn offline. |
| **HSK 3.0 Cấp 1–4 (`src/services/dictionary/hsk3-1-4.json`)** | Bộ từ điển chuẩn HSK 3.0 Cấp 1–4 (**3.189 từ** gồm 254 từ biên soạn tay + 2.935 từ từ nguồn mở MIT `complete-hsk-vocabulary` kèm **Loại từ** chuẩn tiếng Việt như `Danh từ`, `Động từ`, `Tính từ`, `Trợ từ`, `Lượng từ`...), dung lượng JSON thuần chỉ **207 KB**, import đồng bộ trực tiếp vào bundle nên nạp tức thì 0ms giống hệt nhau trên cả PC và Android. |
| **MakeMeAHanzi Chiết tự (`src/services/hanzi/hanziDecomposition.json`)** | Dữ liệu chiết tự offline đầy đủ **9.574 chữ Hán** (chỉ **363 KB** JSON thuần, import thẳng vào bundle): phân loại **Hình thanh / Hội ý / Tượng hình**, tách cấu trúc IDS (`⿰`, `⿱`, `⿴`...), phân biệt nửa **Chỉ Ý** & nửa **Chỉ Âm**, kết hợp bảng nghĩa tiếng Việt ~260 bộ thủ/thành phần và bộ **60 bộ thủ cốt lõi HSK 1–3**. |
| **Tatoeba + Dịch đa tầng** *(online)* | Tự động lấy câu ví dụ tiếng Trung ngắn gọn (5–22 chữ) từ Tatoeba kèm nghĩa tiếng Việt theo chuỗi dự phòng đồng nhất PC & Android: *Bản dịch Việt sẵn trên Tatoeba → Google Translate (`gtx` + retry `dict-chrome-ex`) → MyMemory API → dự phòng dịch từ bản tiếng Anh trên Tatoeba*. |

### 2.4. Đóng gói đa nền tảng & CI/CD
| Công cụ / Thư viện | Vai trò |
| :--- | :--- |
| **electron** (`45`) + **electron-builder** (`26`) | Đóng gói Windows Portable `.exe` + cung cấp cầu IPC (`preload.cjs` / `main.cjs`) tải & cache MP3, đọc 32 file nét chữ JSON nội bộ (tránh hạn chế `file://`) và gọi Tatoeba/dịch nghĩa. |
| **@capacitor/core**, **@capacitor/cli**, **@capacitor/android** (`9.2`) | Đóng gói dự án Android native (Gradle 9.8 / AGP 9.4 / Java 21); dùng `CapacitorHttp` với `responseType: 'text'` + `User-Agent` chuẩn Chrome để tải MP3, Tatoeba & dịch nghĩa đồng bộ 100% với PC. |
| **@capacitor-community/text-to-speech** (`9.0`) | Bộ đọc Native Android TTS dùng làm lớp dự phòng khi mất mạng hoàn toàn với từ chưa từng cache. |
| **@capacitor/app** (`9.0`) | Bắt sự kiện nút Quay lại (Back button / vuốt Back) trên Android. |
| **@capacitor/filesystem** + **@capacitor/share** (`9.0`) | Ghi file JSON sao lưu thật vào `Documents/TN_HanziQuiz` & `Cache` và mở bảng Chia sẻ gốc của Android (Zalo, Drive, Files...) thay cho link tải `blob:` vốn bị Android WebView chặn. |
| **GitHub Actions** (`release.yml`) | Build song song Windows Portable `.exe` & Android `.apk` và phát hành tự động lên GitHub Releases. |

---

## 3. Cấu trúc mã nguồn & Thiết kế dữ liệu

### 3.1. Cây thư mục
```text
├── .github/workflows/release.yml           # CI/CD hỗ trợ tag v* (cả 2), win-v* (riêng PC), apk-v* (riêng Android)
├── electron/
│   ├── main.cjs                            # IPC: tts:fetch-chinese-audio, hanzi:read-stroke-bucket, dict:translate-zh-vi, dict:fetch-tatoeba-example
│   └── preload.cjs                         # Cầu contextBridge (window.electronTTS, window.electronApp)
├── android/                                # Dự án native Android do Capacitor quản lý
├── build/icon.png                          # Icon 512x512
├── scripts/
│   ├── build-stroke-buckets.mjs            # Chia 9.574 chữ Hán thành 32 file JSON thuần public/data/strokes/b00..b31.json
│   └── build-native.mjs                    # Chạy tạo bucket nét chữ -> tsc -> vite build với BUILD_TARGET=native
└── src/
    ├── core/
    │   ├── interfaces/                     # IVocabRepository, IAudioProvider, StudyModeDescriptor
    │   ├── models/                         # Deck, VocabItem (deckIds[], meta.partOfSpeech, progress SRS), QuizConfig, FlashcardConfig
    │   ├── navigation/                     # backNavigation.ts (LIFO priority stack cho nút Back Android)
    │   └── utils/                          # Fisher-Yates shuffle, tìm kiếm không dấu (gồm Loại từ), đổi dấu Pinyin số, bulk parser
    ├── services/
    │   ├── audio/                          # HybridAudioProvider (MP3 đồng bộ PC & Android + kiểm tra Content-Type + cache + prefetch batch)
    │   ├── dictionary/                     # hsk3-1-4.json (207 KB nhúng sẵn) + hsk3Loader.ts + autoFillService.ts (Tatoeba + dịch đa tầng)
    │   ├── hanzi/                          # strokeLoader.ts (đọc 32 gói JSON thuần offline qua IPC/fetch)
    │   ├── seed/                           # starterData.ts (20 từ mẫu HSK 1) + commonHanziDict.ts (254 từ HSK kèm ví dụ)
    │   └── storage/                        # db.ts (Dexie v2), indexedDbRepository.ts (CRUD, backfill, backup JSON), backupTransfer.ts
    ├── modules/                            # library / decks / flashcard / quiz / hanzi-writer / settings
    ├── shared/                             # Modal (khóa cuộn nền + Back handler), SpeakButton (kèm nút đổi tốc độ nhanh)
    └── App.tsx                             # PC Sidebar, Mobile Bottom Nav 6 tab, Android Back + Double-back-to-exit
```

### 3.2. Schema dữ liệu tương thích ngược & Mở rộng an toàn
- **Quan hệ nhiều–nhiều không nhân đôi từ (`deckIds?: string[]` + `deckId: string`):** 1 từ trong Kho có thể thuộc 0, 1 hoặc nhiều Bộ từ mà không tạo bản sao thừa; sửa từ ở 1 nơi cập nhật mọi nơi; tương thích ngược 100% với file JSON sao lưu cũ.
- **Trường Loại từ (`meta.partOfSpeech?: string`):** Bổ sung mượt mà vào `VocabMeta` mà vẫn giữ nguyên `meta.sinoVietnamese?: string` cho các bản sao lưu cũ (không gây xung đột dữ liệu).
- **Nâng cấp Dexie an toàn (`v1 → v2`):** Chỉ bổ sung bảng `audioCache: 'key, updatedAt'`, giữ nguyên hoàn toàn chỉ mục của `decks` và `vocabs`.
- **Seed idempotent & Backfill tự động:** Dùng ID cố định + singleton promise guard chống trùng dữ liệu dưới React StrictMode; `backfillStarterExampleMeanings()` tự bổ sung nghĩa ví dụ và Loại từ cho 20 từ mẫu cũ mà không mất tiến độ học.

---

## 4. Danh mục đầy đủ Tính năng (Từ Lớn đến Cỏn Con)

### 4.1. Kho từ vựng (`LibraryView`)
- Lưu trữ tập trung toàn bộ từ, tìm kiếm không dấu đa ngôn ngữ (`normalizeSearchText`: xử lý dấu tiếng Việt `đ→d`, dấu thanh Pinyin, gõ liền không cách `nihao`/`xuexi`, tìm theo cả **Loại từ** như `tro tu`, `dong tu`).
- Lọc theo Bộ từ / Chưa gắn bộ; hiển thị nhãn **Loại từ**, ghi chú, badge các bộ chứa từ, tỷ lệ % chính xác, nút loa đọc từ, nút Xem/Tập viết và **hộp Câu ví dụ kèm Pinyin tự động + Nghĩa + nút loa nghe ngay câu ví dụ**.
- **Form Thêm/Sửa từ thông minh (`VocabFormModal`):**
  - Bố cục 2 cột trên PC thẳng hàng tuyệt đối (`h-6` tiêu đề + `h-11` cho Chữ Hán/Pinyin; `h-5` + `h-10` cho Loại từ/Ghi chú và Ví dụ/Nghĩa ví dụ).
  - Gõ Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt ngay vào ô Chữ Hán → hiện **dropdown gợi ý trực tiếp từ 3.189 từ chuẩn HSK 3.0 (Cấp 1–4)** + Kho từ (hiển thị nhãn `Loại từ`, `HSK 1..4` / `Kho`).
  - Chọn gợi ý hoặc bấm **"Tự điền tất cả"**: điền ngay Pinyin, **Loại từ**, Nghĩa tiếng Việt từ bộ offline; nếu có Internet thì tự động lấy câu ví dụ Tatoeba + dịch sang tiếng Việt (nếu đã nhập tay câu ví dụ mà thiếu nghĩa ví dụ thì cũng tự dịch hộ luôn!).
  - Ô **Loại từ** hỗ trợ chọn nhanh 12 loại từ thông dụng (`Danh từ`, `Động từ`, `Tính từ`, `Phó từ`, `Trợ từ`, `Lượng từ`, `Đại từ`, `Giới từ`, `Liên từ`, `Số từ`, `Thán từ`, `Thành ngữ / Cụm từ`) hoặc gõ tùy chỉnh tự do.
  - Tự chuyển Pinyin dạng số (`ni3 hao3`, `lv4`) sang dấu thanh điệu chuẩn (`nǐ hǎo`, `lǜ`); hiển thị preview Pinyin tự động ngay dưới ô nhập Câu ví dụ.
- **Nhập & Xóa hàng loạt (`BulkImportModal` + chế độ Chọn nhiều):** Dán 20+ từ từ Excel/Notepad (tự nhận `Tab`/`|`/`:`/`;`/`,`, bỏ header, hỗ trợ 2 cột tự sinh Pinyin hoặc 3–4 cột, tự ghép Loại từ nếu khớp HSK 3.0); chế độ **Xóa hàng loạt** cho phép chọn nhiều thẻ (hoặc chọn tất cả đang lọc) và xóa sạch cùng lúc qua `db.vocabs.bulkDelete`.

### 4.2. Bộ từ (`DecksView` + `DeckModal` + `PickFromLibraryModal`)
- Tạo bộ mới với 8 sắc màu dịu mắt và chọn ngay bước tiếp theo (*Chọn từ Kho* / *Thêm thủ công* / *Nhập hàng loạt* / *Tạo bộ trống*).
- Modal **Chọn từ từ Kho**: tìm không dấu theo Hán/Pinyin/Nghĩa/Loại từ, đánh dấu từ *Đã có trong bộ*, nút *Chọn tất cả*, gắn nhiều từ trong 1 thao tác.
- **Nút "Tải âm thanh offline"** trong chi tiết từng bộ: tải trước hàng loạt (3 luồng song song kèm tiến độ `x/y`) toàn bộ MP3 của từ vựng, từng chữ đơn và câu ví dụ vào cache thiết bị để học offline hoàn toàn.
- Gỡ từ khỏi bộ / xóa bộ chỉ gỡ liên kết, bảo toàn dữ liệu gốc trong Kho.

### 4.3. Lật thẻ Flashcard (`FlashcardView` + `flashcardEngine.ts`)
- Chọn nguồn từ 1/nhiều Bộ từ, **Toàn bộ Kho từ vựng** hoặc bật lọc **Chỉ từ cần ôn SRS** (`streak < 2` hoặc đến hạn `nextReviewAt <= now`).
- **11 chế độ lật thẻ** giữa Chữ Hán, Pinyin và Nghĩa, bao gồm **Hỗn hợp ngẫu nhiên** và chế độ chuyên luyện nhớ mặt chữ **Pinyin + Nghĩa → Hán**.
- Hiệu ứng lật thẻ 3D bằng CSS Grid chồng mặt (`grid-area: 1 / 1`) chống tràn/cắt câu ví dụ dài, tách `pointer-events` giữa 2 mặt và gắn `key={currentCard.id}` để chuyển thẻ mới không bao giờ bị lóe đáp án mặt sau.
- Mặt trước tự bật loa với thẻ có Hán/Pinyin (ẩn khi chỉ có Nghĩa), có tùy chọn **Tự động phát âm** và nút **Gợi ý bộ thủ** (tách bộ cấu tạo không lộ mặt chữ đích); mặt sau hiện đáp án chính + đầy đủ thông tin từ + Loại từ + **Chiết tự nhanh** (kèm mẹo liên tưởng cá nhân) + Câu ví dụ (kèm nút nghe) + nút **Xem cách viết (W)**.
- Hỗ trợ đánh giá **Chưa thuộc / Đã thuộc** (nút bấm, vuốt trái/phải trên điện thoại, phím tắt PC `Space`, `1`/`←`, `2`/`→`, `A`, `W`), cập nhật thẳng tiến độ SRS trong IndexedDB và nút **Lật lại riêng các thẻ chưa thuộc**.

### 4.4. Trắc nghiệm (`QuizView` + `quizEngine.ts`)
- Chọn nguồn từ 1/nhiều Bộ từ hoặc **Toàn bộ Kho từ vựng**.
- 10 chế độ hỏi – đáp; đặt **Hỗn hợp ngẫu nhiên** ở vị trí đầu tiên và chọn sẵn mặc định.
- **Tùy chọn "Chỉ hiện nghĩa đáp án sau khi chọn":** Với các kiểu đáp án có kèm sẵn nghĩa (`Hán → Pinyin + Nghĩa`, `Pinyin → Hán + Nghĩa` và các câu tương ứng trong Hỗn hợp), ẩn dòng nghĩa trước khi trả lời (kèm khử trùng đáp án nhiễu theo phần hiển thị trước khi chọn để tránh 2 đáp án giống nhau trước lúc bấm) rồi hiện nghĩa ngay sau khi trả lời; các kiểu không liên quan giữ nguyên.
- Đảo câu **Fisher-Yates** + `shuffleAvoidingPreviousOrder` (làm lại không lặp thứ tự cũ) + đảo 4 đáp án + **Smart Distractors** (khử trùng nội dung và ưu tiên ghép từ cùng số chữ Hán).
- **Phát âm thông minh:** Hiện loa trước khi trả lời với câu hỏi bắt đầu bằng **Chữ Hán** và **Pinyin**; ẩn trước khi trả lời với câu hỏi bắt đầu bằng **Nghĩa**.
- Sau khi chọn đáp án: hiện đầy đủ từ + nhãn **Loại từ** + ghi chú + khối **Câu ví dụ (Chữ Hán + Pinyin tự động + Nghĩa Việt + nút nghe câu ví dụ)** + nút **Xem cách viết (W)**.
- Phím tắt PC (`1`–`4`, `Enter`/`Space`, `W`, `Esc`), tổng kết kết quả và nút **Ôn lại riêng các từ vừa sai**.

### 4.5. Tra cứu, Tập viết, Chiết tự & Học 60 Bộ thủ (`WritingLabView` + `HanziWriterPanel` + `HanziDecompositionCard` + `RadicalsStudyView`)
- Đặt gọn 2 tab con ngay trong **Tập viết** (`Viết & Chiết tự` | `Học 60 Bộ thủ`) để giữ thanh đáy Mobile đúng 6 tab thoáng đẹp.
- Tra cứu đồng bộ bằng Chữ Hán / Pinyin (có/không dấu) / Nghĩa tiếng Việt trên toàn bộ Kho từ + **3.189 từ chuẩn HSK 3.0 (Cấp 1–4)** kèm Loại từ, cấp độ HSK và câu ví dụ minh họa; khu **Chọn nhanh 10 từ gần nhất trong Kho** gọn gàng.
- **9.574 chữ Hán đóng gói sẵn offline** qua 32 file JSON thuần (~940 KB/file) đọc trực tiếp bằng `JSON.parse`/`res.json()` trong vài mili-giây, không phụ thuộc `.gz` hay `DecompressionStream`.
- **Giải mã & Chiết tự chữ Hán (`HanziDecompositionCard`):** Tự động hiện dưới khung viết (cả trong Tab Tập viết lẫn Modal Xem cách viết) — phân loại `Hình thanh` / `Hội ý` / `Tượng hình`, tách bộ thủ có gắn nhãn `Chỉ Ý` / `Chỉ Âm`, gợi ý **chữ cùng gốc âm/bộ thủ trong HSK 1–3** (bấm chuyển xem ngay), và ô **Mẹo liên tưởng cá nhân** lưu theo từng chữ đơn (đồng bộ theo file JSON sao lưu).
- **Khu Học 60 Bộ thủ cốt lõi HSK 1–3 (`RadicalsStudyView`):** Tách riêng khỏi Kho từ vựng để không lẫn vào đề trắc nghiệm từ vựng; chia 6 nhóm chủ đề, có nút **Lật thẻ 3D bộ thủ**, **Trắc nghiệm bộ thủ** (ôn riêng bộ sai) và lưu tiến độ Đã thuộc/Chưa thuộc theo file JSON.
- Tách từ ghép thành từng thẻ chữ đơn kèm Pinyin riêng; **2 nút phát âm riêng biệt**: *Nghe chữ đơn đang chọn* và *Nghe cả từ*.
- Xem nét tự động lặp liên tục (nghỉ 950ms giữa các vòng) + Tạm dừng/Tiếp tục/Viết lại/Chạy từng nét/3 tốc độ viết/Nét mờ/Tô màu bộ thủ/Dải minh họa thứ tự từng nét `1 → N` + chế độ **Tập viết tương tác** chấm từng nét và gợi ý sau 2 lần sai.

### 4.6. Phát âm đồng bộ PC & Android (`HybridAudioProvider`)
- **Đồng nhất giọng đọc 100% giữa PC (`.exe`) và Android (`.apk`):** Cả 2 nền tảng đều tải cùng nguồn MP3 `zh-CN` tự nhiên (**Google TTS → dự phòng Youdao TTS**) và cùng kiểm tra `Content-Type` (`audio/*` / `octet-stream`) trước khi lưu cache:
  - PC Electron: tải qua Node `fetch` trong `main.cjs`, cache đĩa tại `userData/tts-cache/*.mp3`.
  - Android APK: tải qua `CapacitorHttp.get({ responseType: 'blob' })`, cache bền vững trong IndexedDB (`db.audioCache`).
- Phát bằng HTML5 `<audio>` hỗ trợ tốc độ `0.4x`–`1.6x` kèm `preservesPitch = true` giữ chuẩn thanh điệu.
- Dự phòng mượt về Native Android TTS nếu mất mạng hoàn toàn với từ chưa từng cache.

---

## 5. Tối ưu UX/UI, Hiệu năng & Đóng gói

1. **Bảng màu dịu mắt 60–30–10:** Nền `#f3f7fb` + `slate`, chủ đạo xanh biển `sky-600/700`, chỉ giữ `emerald` (đúng/thuộc) & `rose` (sai/xóa).
2. **Nút Quay lại Android chuẩn (`backNavigation.ts`):** Priority stack (`100` Modal → `50` Màn hình con → `10` Lịch sử tab → Double-back-to-exit toast 2 giây ở màn gốc).
3. **Cảm ứng cuộn Mobile mượt:** Khóa cuộn nền có ref-counter `activeModalCount`, `overscroll-contain touch-pan-y` trong Modal; gỡ `touch-none` + thêm `pointer-events-none` khi xem nét, chỉ khóa `touch-none` trên đúng ô vẽ lúc tập viết.
4. **Dữ liệu offline JSON thuần không phụ thuộc `.gz`:**
   - Từ điển HSK 3.0 (207 KB) nhúng thẳng trong bundle → 0ms load, không thể lệch giữa PC và Android.
   - 9.574 chữ nét viết chia thành 32 file `.json` thuần sinh lúc build (không commit lên Git) → APK (ZIP) và Portable EXE (7z) tự nén lại ~12 MB mà không gặp bất kỳ lỗi tương thích `aapt2` hay WebView nào.
5. **Tối ưu Windows Portable `.exe` an toàn:** Bỏ NSIS Setup, giữ 1 bản Portable, lọc `electronLanguages: ["en-US", "vi", "zh-CN"]`, loại `!node_modules/**/*` khỏi `app.asar`.
6. **CI/CD linh hoạt:** Tag `v*` build cả 2 nền tảng; tag `win-v*` hoặc `apk-v*` cập nhật riêng từng nền tảng vào cùng một Release.

---

## 6. Nhật ký Sự cố Thực tế & Bài học Kinh nghiệm (Post-Mortem)

| # | Sự cố thực tế đã gặp | Nguyên nhân gốc rễ | Cách xử lý dứt điểm |
| :-: | :--- | :--- | :--- |
| **1** | Tạo trùng **2 bộ HSK 1** khi mở lần đầu | React 19 `<StrictMode>` chạy `useEffect` 2 lần song song trước khi ghi cờ `localStorage`. | Singleton promise guard + ID cố định + `put`/`bulkPut` (idempotent). |
| **2** | Chớp chữ *"Chưa có bộ từ nào"* khi đổi tab | `useLiveQuery` trả về `undefined` lúc đang đọc DB nhưng code gộp `!decks \|\| decks.length === 0`. | Tách riêng `decks === undefined` (đang tải) và `decks.length === 0`. |
| **3** | Mở Xem cách viết bị **lặp mãi nét 1** | 2 `useEffect` gọi chồng `animateCharacter` trong cùng 1 render + callback `onComplete` cũ chưa bị hủy. | Bỏ `useEffect` thừa + gắn bộ đếm `animTokenRef` hủy sạch mọi callback cũ. |
| **4** | Kẹt **không kéo xuống được** trên điện thoại ở Xem/Tập viết | Gắn cứng `touch-none` lên khung chữ Mễ kể cả ở chế độ Xem + Modal thiếu khóa cuộn nền & `overscroll-contain`. | `touch-pan-y` + `pointer-events-none` khi xem nét; chỉ bật `touch-none` lúc tập viết; khóa `body` overflow có bộ đếm trong Modal. |
| **5** | Bản Windows `.exe` **mất tiếng**, còn Android nghe **máy móc** | Windows thiếu gói SAPI `zh-CN`; Android TTS mặc định của nhiều máy là giọng tổng hợp cũ. | Thống nhất **cùng 1 nguồn MP3 `zh-CN`** (Google + Youdao) qua Electron IPC (PC) & `CapacitorHttp` + IndexedDB cache (Android) + `preservesPitch` + kiểm tra `Content-Type`. |
| **6** | Electron `file://` không cho `fetch('./data/strokes/...')` | Chính sách bảo mật Chromium chặn Fetch API trên giao thức `file://`. | Thêm IPC `hanzi:read-stroke-bucket` trong `electron/main.cjs` đọc file JSON trực tiếp từ `dist/data/strokes/`. |
| **7** | `electron-builder` báo lỗi `macro target is not defined` | `${target}` không hợp lệ ở cấp `win.artifactName`. | Khai báo `artifactName` riêng trong block `portable`. |
| **8** | GitHub Actions build Android lỗi 2 lần liên tiếp | (a) `android-actions/setup-android@v3` gọi `sdkmanager tools` đã bị Google xóa; (b) Capacitor CLI v9 đòi `Node.js >= 24`. | Dùng trực tiếp `sdkmanager` cài sẵn trên `ubuntu-latest`, nâng `node-version: 24` và tăng Gradle heap `-Xmx2048m`. |
| **9** | Bấm **Xuất JSON** trên bản Android `.apk` hiện báo thành công nhưng không có file trong máy | Android WebView mặc định bỏ qua link tải `<a href="blob:..." download>` của trình duyệt Web. | Dùng `@capacitor/filesystem` ghi file thật vào `Documents/TN_HanziQuiz` + `Cache` rồi mở bảng Chia sẻ gốc `@capacitor/share` (qua `FileProvider`), kèm nút **Sao chép / Dán mã JSON**. |
| **10** | Nạp file `.json.gz` gặp lỗi giải nén trùng hoặc rớt ngầm trên Android (PC hiện 3.189 từ, Android chỉ còn **254 từ**) | Android `aapt2` / `AssetManager` xử lý đặc biệt file đuôi `.gz` trong `assets/` và phụ thuộc `DecompressionStream` của Android WebView; lỗi bị nuốt im lặng khiến Android rơi về 254 từ dự phòng. | **Bỏ hoàn toàn `.gz`:** Nhúng thẳng `hsk3-1-4.json` (207 KB) vào bundle (0ms, đồng bộ 100% PC & Android) và chuyển 32 gói nét chữ sang **`.json` thuần** (APK/EXE tự nén lại khi đóng gói). |
| **11** | Tự điền ví dụ trên Android hay bị **chỉ có câu tiếng Trung mà trống Nghĩa ví dụ** | (a) `CapacitorHttp` thiếu `User-Agent` dễ bị Google Translate chặn; (b) `responseType: 'json'` của Capacitor Android lỗi khi parse mảng JSON lồng nhau `[[[...]]]` và trả về `string`; (c) không retry; (d) `exampleCache` lưu luôn kết quả thiếu nghĩa. | Gửi đầy đủ `User-Agent`, chuyển `CapacitorHttp` sang `responseType: 'text'` + `JSON.parse()` bên JS, thêm retry + MyMemory + dự phòng dịch từ bản tiếng Anh Tatoeba, và chỉ cache khi đủ cả câu + nghĩa. |
| **12** | Hai ô **Chữ Hán** và **Pinyin** trên PC bị lệch hàng | Nhãn bên trái dài bị xuống 2 dòng và 2 ô nhập có cỡ chữ / chiều cao khác nhau. | Rút gọn nhãn 1 dòng, khóa đồng đều chiều cao nhãn (`h-6`) và chiều cao ô nhập (`h-11`) cho cả hai cột. |

---

## 7. Checklist vàng cho dự án App tiếp theo

1. **Local-First (IndexedDB) + Backup JSON** là kiến trúc gọn, bền và nhanh nhất cho app học tập cá nhân.
2. **Dùng mảng quan hệ (`deckIds[]`)** ngay từ đầu nếu 1 phần tử có thể thuộc nhiều danh mục.
3. **Tránh đặt file đuôi `.gz` trong `assets/` Android:** Vì file `.apk` (ZIP) và `.exe` (7z) vốn tự động nén file `.json` thuần rất tốt — dùng `.json` thuần giúp tránh 100% lỗi `aapt2`, `Content-Encoding` và `DecompressionStream` trên mọi đời máy.
4. **Dùng `CapacitorHttp` với `responseType: 'text'` + `User-Agent` chuẩn** khi gọi API ngoài trả về JSON mảng phức tạp, và **không bao giờ cache kết quả lỗi hoặc thiếu dữ liệu**.
5. **Kiểm tra `touch-action` và khóa cuộn Modal trên màn hình `390×844`** ngay khi làm bất kỳ vùng tương tác vẽ/chạm nào, đồng thời căn chiều cao cố định cho tiêu đề & input của các form 2 cột trên PC.
6. **Luôn test thực tế trên môi trường đích** (`build:native` + `android:sync` + Electron smoke test + kiểm tra giao diện trực quan PC & Mobile) trước khi gắn tag phát hành.
