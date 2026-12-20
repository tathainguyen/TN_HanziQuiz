# 📘 TN HanziQuiz — Hồ Sơ Kiến Trúc, Tính Năng, Tối Ưu & Bài Học Kinh Nghiệm

Tài liệu ghi chép toàn diện mọi chi tiết bên trong dự án **TN HanziQuiz (v1.4.0)** — từ công nghệ, thư viện, kiến trúc dữ liệu, các tính năng lớn đến từng chi tiết UX nhỏ, cách tối ưu đóng gói cho tới **toàn bộ các sự cố thực tế đã gặp và cách xử lý dứt điểm** — dùng làm tài liệu tham khảo cho các dự án ứng dụng đa nền tảng về sau.

---

## 1. Tổng quan & Triết lý thiết kế

- **Một mã nguồn — Ba nền tảng (Single Codebase, Multi-Platform):**
  - **Web / PWA:** Chạy trên trình duyệt PC & Mobile, hỗ trợ cài ra màn hình chính.
  - **Windows Desktop (`.exe`):** Bản Portable chạy ngay đóng gói bằng **Electron**.
  - **Android (`.apk`):** Bản cài đặt trực tiếp đóng gói bằng **Capacitor**.
- **Local-First kết hợp Cache thông minh:**
  - Không cần Backend hay Database ngoài; dữ liệu từ vựng lưu bằng **IndexedDB (Dexie)**, chuyển dữ liệu PC ↔ điện thoại bằng **Xuất / Nhập file `.json`**.
  - Đóng gói sẵn **font giao diện (`Be Vietnam Pro`)** và **9.574 chữ nét viết Hán tự** offline ngay trong bản cài đặt; phát âm dùng giọng MP3 chất lượng cao tải qua mạng lần đầu rồi lưu cache cục bộ (+ nút tải sẵn offline cho cả bộ từ).
- **Kiến trúc mở (Modular + Adapter Pattern):**
  - Tách biệt hoàn toàn `core/` (nghiệp vụ thuần TS), `services/` (lưu trữ, âm thanh, từ điển, nét chữ) và `modules/` (5 tab tính năng độc lập).

---

## 2. Công nghệ, Công cụ & Thư viện sử dụng

### 2.1. Core Frontend & UI
| Công cụ / Thư viện | Phiên bản | Vai trò |
| :--- | :--- | :--- |
| **React** | `19.1` | Giao diện thành phần. |
| **TypeScript** | `5.8` (`strict: true`) | Kiểm tra kiểu dữ liệu nghiêm ngặt. |
| **Vite** | `6.3` | Bundler tốc độ cao (~2s build production). |
| **Tailwind CSS** | `4.1` (`@tailwindcss/vite`) | Styling đồng nhất và responsive PC/Mobile. |
| **@fontsource/be-vietnam-pro** | `5.x` | Đóng gói sẵn font `Be Vietnam Pro` (400–800) offline không phụ thuộc Google Fonts. |
| **lucide-react** | `0.511` | Bộ icon vector nhẹ. |

### 2.2. Lưu trữ cục bộ
| Thư viện | Vai trò |
| :--- | :--- |
| **Dexie.js** (`dexie`) + **dexie-react-hooks** | Bọc IndexedDB với Schema v2 gồm 3 bảng: `decks`, `vocabs`, và `audioCache` (lưu MP3 phát âm offline trên Android/Web); `useLiveQuery` tự động cập nhật UI theo thời gian thực. |

### 2.3. Thư viện chuyên biệt cho Tiếng Trung
| Thư viện | Vai trò |
| :--- | :--- |
| **hanzi-writer** (`3.7`) + **hanzi-writer-data** *(devDep)* | Animation nét chữ & tập viết chấm nét. Bộ `hanzi-writer-data` (9.574 chữ) được script `build-stroke-buckets.mjs` nén thành **32 file `.json.gz` (~11.9 MB)** tự động khi build để đóng gói offline 100% mà không làm nặng repo Git. |
| **pinyin-pro** (`3.26`) | Tự động sinh Pinyin có dấu từ bất kỳ chữ Hán, từ ghép hay câu ví dụ nào hoàn toàn offline. |
| **HSK 3.0 Cấp 1–4 (`public/data/hsk3-1-4.json.gz`)** | Bộ từ điển chuẩn HSK 3.0 Cấp 1–4 (**3.181 từ** từ nguồn mở MIT `complete-hsk-vocabulary` đã lọc họ tên/dị thể và chuẩn hóa nghĩa tiếng Việt), nén gzip chỉ **58.9 KB**; kết hợp với 254 từ cốt lõi biên soạn tay thành ~3.189 mục tra cứu offline < 1ms. |
| **Tatoeba API** *(online)* | Tự động lấy câu ví dụ tiếng Trung ngắn gọn (5–22 chữ) cho các từ HSK 3.0 chưa có sẵn ví dụ offline (qua Electron IPC trên PC và `CapacitorHttp` trên Android, kèm dịch tiếng Việt nếu Tatoeba chưa có bản dịch Việt). |

### 2.4. Đóng gói đa nền tảng & CI/CD
| Công cụ / Thư viện | Vai trò |
| :--- | :--- |
| **vite-plugin-pwa** | Sinh Service Worker + Manifest cho bản Web/PWA + cache bucket nét chữ. |
| **electron** (`45`) + **electron-builder** (`26`) | Đóng gói Windows Portable `.exe` + cung cấp cầu IPC (`preload.cjs` / `main.cjs`) tải & cache MP3, đọc bucket nét chữ nội bộ (tránh hạn chế `file://`) và dịch nghĩa dự phòng online. |
| **@capacitor/core**, **@capacitor/cli**, **@capacitor/android** (`9.2`) | Đóng gói dự án Android native (Gradle 9.8 / AGP 9.4 / Java 21); dùng `CapacitorHttp` sẵn có trong core để tải MP3 & dịch nghĩa vượt qua CORS không cần cài plugin HTTP ngoài. |
| **@capacitor-community/text-to-speech** (`9.0`) | Bộ đọc Native Android TTS dùng làm lớp dự phòng khi mất mạng hoàn toàn với từ chưa từng cache. |
| **@capacitor/app** (`9.0`) | Bắt sự kiện nút Quay lại (Back button / vuốt Back) trên Android. |
| **@capacitor/filesystem** + **@capacitor/share** (`9.0`) | Ghi file JSON sao lưu thật vào `Documents/TN_HanziQuiz` & `Cache` và mở bảng Chia sẻ gốc của Android (Zalo, Drive, Files...) thay cho link tải `blob:` vốn bị Android WebView chặn. |
| **GitHub Actions** (`release.yml`) | Build song song Windows Portable `.exe` & Android `.apk` và phát hành tự động lên GitHub Releases. |

---

## 3. Cấu trúc mã nguồn & Thiết kế dữ liệu

### 3.1. Cây thư mục
```text
├── .github/workflows/release.yml   # CI/CD hỗ trợ tag v* (cả 2), win-v* (riêng PC) và workflow_dispatch
├── electron/
│   ├── main.cjs                    # IPC: tts:fetch-chinese-audio, hanzi:read-stroke-bucket, dict:translate-zh-vi
│   └── preload.cjs                 # Cầu contextBridge (window.electronTTS, window.electronApp)
├── android/                        # Dự án native Android do Capacitor quản lý
├── build/icon.png                  # Icon 512x512
├── scripts/
│   ├── build-stroke-buckets.mjs    # Nén 9.574 chữ Hán thành 32 file public/data/strokes/b00..b31.json.gz
│   └── build-native.mjs            # Chạy nén nét chữ -> tsc -> vite build với BUILD_TARGET=native
└── src/
    ├── core/
    │   ├── interfaces/             # IVocabRepository, IAudioProvider, StudyModeDescriptor
    │   ├── models/                 # Deck, VocabItem (deckIds[], meta, progress SRS), QuizConfig
    │   ├── navigation/             # backNavigation.ts (LIFO priority stack cho nút Back Android)
    │   └── utils/                  # Fisher-Yates shuffle, tìm kiếm không dấu, đổi dấu Pinyin số, bulk parser
    ├── services/
    │   ├── audio/                  # HybridAudioProvider (MP3 đồng bộ PC & Android + cache + prefetch batch)
    │   ├── dictionary/             # autoFillService.ts (tra offline HSK + dịch online dự phòng)
    │   ├── hanzi/                  # strokeLoader.ts (đọc 32 bucket gzip offline qua IPC/DecompressionStream)
    │   ├── seed/                   # starterData.ts (20 từ mẫu HSK 1) + commonHanziDict.ts (~230 từ HSK kèm ví dụ)
    │   └── storage/                # db.ts (Dexie v2) + indexedDbRepository.ts (CRUD, backfill, backup JSON)
    ├── modules/                    # library / decks / quiz / hanzi-writer / settings
    ├── shared/                     # Modal (khóa cuộn nền + Back handler), SpeakButton (kèm nút đổi tốc độ nhanh)
    └── App.tsx                     # PC Sidebar, Mobile Bottom Nav 5 tab, Android Back + Double-back-to-exit
```

### 3.2. Schema dữ liệu tương thích ngược & Mở rộng an toàn
- **Quan hệ nhiều–nhiều không nhân đôi từ (`deckIds?: string[]` + `deckId: string`):** 1 từ trong Kho có thể thuộc 0, 1 hoặc nhiều Bộ từ mà không tạo bản sao thừa; sửa từ ở 1 nơi cập nhật mọi nơi; tương thích ngược 100% với file JSON sao lưu cũ.
- **Nâng cấp Dexie an toàn (`v1 → v2`):** Chỉ bổ sung bảng `audioCache: 'key, updatedAt'`, giữ nguyên hoàn toàn chỉ mục của `decks` và `vocabs`.
- **Seed idempotent & Backfill tự động:** Dùng ID cố định + singleton promise guard chống trùng dữ liệu dưới React StrictMode; `backfillStarterExampleMeanings()` bổ sung nghĩa câu ví dụ cho 20 từ mẫu cũ mà không mất tiến độ học.

---

## 4. Danh mục đầy đủ Tính năng (Từ Lớn đến Cỏn Con)

### 4.1. Kho từ vựng (`LibraryView`)
- Lưu trữ tập trung toàn bộ từ, tìm kiếm không dấu đa ngôn ngữ (`normalizeSearchText`: xử lý dấu tiếng Việt `đ→d`, dấu thanh Pinyin, gõ liền không cách `nihao`/`xuexi`).
- Lọc theo Bộ từ / Chưa gắn bộ; hiển thị badge các bộ chứa từ, tỷ lệ % chính xác, nút loa đọc từ, nút Xem/Tập viết và **hộp Câu ví dụ kèm Pinyin tự động + Nghĩa + nút loa nghe ngay câu ví dụ** (có ở cả Kho từ vựng lẫn Bộ từ).
- **Form Thêm/Sửa từ thông minh (`VocabFormModal`):**
  - Gõ Chữ Hán, Pinyin hoặc Nghĩa tiếng Việt ngay vào ô đầu tiên → hiện **dropdown gợi ý trực tiếp từ ~3.189 từ chuẩn HSK 3.0 (Cấp 1–4)** + Kho từ (hiển thị nhãn `HSK 1..4` / `Kho`).
  - Chọn gợi ý hoặc bấm **"Tự điền tất cả"**: điền ngay Pinyin, Nghĩa tiếng Việt, Hán Việt từ bộ offline; nếu có Internet và từ chưa có sẵn câu ví dụ thì tự động tìm câu ví dụ Tatoeba + dịch sang tiếng Việt; gặp từ hiếm ngoài HSK 1–4 tự dịch nghĩa online (vẫn giữ 100% nhập tay tự do).
  - Tự chuyển Pinyin dạng số (`ni3 hao3`, `lv4`) sang dấu thanh điệu chuẩn (`nǐ hǎo`, `lǜ`); hiển thị preview Pinyin tự động ngay dưới ô nhập Câu ví dụ.
- **Nhập hàng loạt (`BulkImportModal`):** Dán 20+ từ từ Excel/Notepad (tự nhận `Tab`/`|`/`:`/`;`/`,`, bỏ header, hỗ trợ 2 cột tự sinh Pinyin hoặc 3–4 cột) kèm bảng xem trước.

### 4.2. Bộ từ (`DecksView` + `DeckModal` + `PickFromLibraryModal`)
- Tạo bộ mới với 8 sắc màu dịu mắt và chọn ngay bước tiếp theo (*Chọn từ Kho* / *Thêm thủ công* / *Nhập hàng loạt* / *Tạo bộ trống*).
- Modal **Chọn từ từ Kho**: tìm không dấu, đánh dấu từ *Đã có trong bộ*, nút *Chọn tất cả*, gắn nhiều từ trong 1 thao tác.
- **Nút "Tải âm thanh offline"** trong chi tiết từng bộ: tải trước hàng loạt (3 luồng song song kèm tiến độ `x/y`) toàn bộ MP3 của từ vựng, từng chữ đơn và câu ví dụ vào cache thiết bị để học offline hoàn toàn.
- Gỡ từ khỏi bộ / xóa bộ chỉ gỡ liên kết, bảo toàn dữ liệu gốc trong Kho.

### 4.3. Trắc nghiệm (`QuizView` + `quizEngine.ts`)
- Chọn nguồn từ 1/nhiều Bộ từ hoặc **Toàn bộ Kho từ vựng**.
- 10 chế độ hỏi – đáp; đặt **Hỗn hợp ngẫu nhiên** ở vị trí đầu tiên và chọn sẵn mặc định.
- Đảo câu **Fisher-Yates** + `shuffleAvoidingPreviousOrder` (làm lại không lặp thứ tự cũ) + đảo 4 đáp án + **Smart Distractors** (khử trùng nội dung và ưu tiên ghép từ cùng số chữ Hán).
- **Phát âm thông minh:** Hiện loa trước khi trả lời với câu hỏi bắt đầu bằng **Chữ Hán** và **Pinyin**; ẩn trước khi trả lời với câu hỏi bắt đầu bằng **Nghĩa**.
- Sau khi chọn đáp án: hiện đầy đủ từ + khối **Câu ví dụ (Chữ Hán + Pinyin tự động + Nghĩa Việt + nút nghe câu ví dụ)** + nút **Xem cách viết (W)**.
- Phím tắt PC (`1`–`4`, `Enter`/`Space`, `W`, `Esc`), tổng kết kết quả và nút **Ôn lại riêng các từ vừa sai**.

### 4.4. Tra cứu & Tập viết (`WritingLabView` + `HanziWriterPanel`)
- Tra cứu bằng Chữ Hán / Pinyin (có/không dấu) / Nghĩa tiếng Việt trên toàn bộ Kho từ + **~230 từ HSK tích hợp sẵn** (hiển thị kèm khối Câu ví dụ + Pinyin + Nghĩa + Loa).
- **9.574 chữ Hán đóng gói sẵn offline** qua 32 bucket `.json.gz` (~370 KB/bucket) giải nén trong ~15ms, có fallback CDN cho chữ cực hiếm.
- Tách từ ghép thành từng thẻ chữ đơn kèm Pinyin riêng; **2 nút phát âm riêng biệt**: *Nghe chữ đơn đang chọn* và *Nghe cả từ*.
- Xem nét tự động lặp liên tục (nghỉ 950ms giữa các vòng) + Tạm dừng/Tiếp tục/Viết lại/Chạy từng nét/3 tốc độ viết/Nét mờ/Tô màu bộ thủ/Dải minh họa thứ tự từng nét `1 → N` + chế độ **Tập viết tương tác** chấm từng nét và gợi ý sau 2 lần sai.

### 4.5. Phát âm đồng bộ PC & Android (`HybridAudioProvider`)
- **Đồng nhất giọng đọc 100% giữa PC (`.exe`) và Android (`.apk`):** Cả 2 nền tảng đều tải cùng nguồn MP3 `zh-CN` tự nhiên (**Google TTS → dự phòng Youdao TTS**):
  - PC Electron: tải qua Node `fetch` trong `main.cjs`, cache đĩa tại `userData/tts-cache/*.mp3`.
  - Android APK: tải qua `CapacitorHttp.get({ responseType: 'blob' })`, cache bền vững trong IndexedDB (`db.audioCache`).
- Phát bằng HTML5 `<audio>` hỗ trợ tốc độ `0.4x`–`1.6x` kèm `preservesPitch = true` giữ chuẩn thanh điệu.
- Dự phòng mượt về Native Android TTS / Web Speech API nếu mất mạng hoàn toàn với từ chưa từng cache.

---

## 5. Tối ưu UX/UI, Hiệu năng & Đóng gói

1. **Bảng màu dịu mắt 60–30–10:** Nền `#f3f7fb` + `slate`, chủ đạo xanh biển `sky-600/700`, chỉ giữ `emerald` (đúng/thuộc) & `rose` (sai/xóa).
2. **Nút Quay lại Android chuẩn (`backNavigation.ts`):** Priority stack (`100` Modal → `50` Màn hình con → `10` Lịch sử tab → Double-back-to-exit toast 2 giây ở màn gốc).
3. **Cảm ứng cuộn Mobile mượt:** Khóa cuộn nền có ref-counter `activeModalCount`, `overscroll-contain touch-pan-y` trong Modal; gỡ `touch-none` + thêm `pointer-events-none` khi xem nét, chỉ khóa `touch-none` trên đúng ô vẽ lúc tập viết.
4. **Đóng gói 9.574 chữ thành 32 bucket `.json.gz` sinh tự động khi build:**
   - Không đưa 9.574 file hay 12 MB binary vào Git repo → `git push`/`clone` vẫn siêu nhanh.
   - Đóng gói vào APK/EXE chỉ thêm 32 file (~11.9 MB) nên không làm chậm Gradle hay Electron Builder; mỗi lần tra chữ chỉ giải nén 1 bucket ~370 KB (không tốn RAM điện thoại).
5. **Tối ưu Windows Portable `.exe` an toàn:** Bỏ NSIS Setup, giữ 1 bản Portable, lọc `electronLanguages: ["en-US", "vi", "zh-CN"]`, loại `!node_modules/**/*` khỏi `app.asar` (vì Vite đã bundle frontend vào `dist/` và Electron main chỉ dùng built-in Node APIs).
6. **CI/CD linh hoạt:** Tag `v*` build cả 2 nền tảng; tag `win-v*` chỉ build lại `.exe` và cập nhật đè vào Release cũ mà giữ nguyên `.apk`.

---

## 6. Nhật ký Sự cố Thực tế & Bài học Kinh nghiệm (Post-Mortem)

| # | Sự cố thực tế đã gặp | Nguyên nhân gốc rễ | Cách xử lý dứt điểm |
| :-: | :--- | :--- | :--- |
| **1** | Tạo trùng **2 bộ HSK 1** khi mở lần đầu | React 19 `<StrictMode>` chạy `useEffect` 2 lần song song trước khi ghi cờ `localStorage`. | Singleton promise guard + ID cố định + `put`/`bulkPut` (idempotent). |
| **2** | Chớp chữ *"Chưa có bộ từ nào"* khi đổi tab | `useLiveQuery` trả về `undefined` lúc đang đọc DB nhưng code gộp `!decks \|\| decks.length === 0`. | Tách riêng `decks === undefined` (đang tải) và `decks.length === 0`. |
| **3** | Mở Xem cách viết bị **lặp mãi nét 1** | 2 `useEffect` gọi chồng `animateCharacter` trong cùng 1 render + callback `onComplete` cũ chưa bị hủy. | Bỏ `useEffect` thừa + gắn bộ đếm `animTokenRef` hủy sạch mọi callback cũ. |
| **4** | Kẹt **không kéo xuống được** trên điện thoại ở Xem/Tập viết | Gắn cứng `touch-none` lên khung chữ Mễ kể cả ở chế độ Xem + Modal thiếu khóa cuộn nền & `overscroll-contain`. | `touch-pan-y` + `pointer-events-none` khi xem nét; chỉ bật `touch-none` lúc tập viết; khóa `body` overflow có bộ đếm trong Modal. |
| **5** | Bản Windows `.exe` **mất tiếng**, còn Android nghe **máy móc** | Windows thiếu gói SAPI `zh-CN`; Android TTS mặc định của nhiều máy là giọng tổng hợp cũ. | Thống nhất **cùng 1 nguồn MP3 `zh-CN`** (Google + Youdao) qua Electron IPC (PC) & `CapacitorHttp` + IndexedDB cache (Android) + `preservesPitch`. |
| **6** | Electron `file://` không cho `fetch('./data/strokes/...')` | Chính sách bảo mật Chromium chặn Fetch API trên giao thức `file://`. | Thêm IPC `hanzi:read-stroke-bucket` trong `electron/main.cjs` đọc & giải nén gzip trực tiếp từ `dist/data/strokes/`. |
| **7** | `electron-builder` báo lỗi `macro target is not defined` | `${target}` không hợp lệ ở cấp `win.artifactName`. | Khai báo `artifactName` riêng trong block `portable`. |
| **8** | GitHub Actions build Android lỗi 2 lần liên tiếp | (a) `android-actions/setup-android@v3` gọi `sdkmanager tools` đã bị Google xóa; (b) Capacitor CLI v9 đòi `Node.js >= 24`. | Dùng trực tiếp `sdkmanager` cài sẵn trên `ubuntu-latest`, nâng `node-version: 24` và tăng Gradle heap `-Xmx2048m`. |
| **9** | Bấm **Xuất JSON** trên bản Android `.apk` hiện báo thành công nhưng không có file trong máy | Android WebView mặc định bỏ qua link tải `<a href="blob:..." download>` của trình duyệt Web. | Dùng `@capacitor/filesystem` ghi file thật vào `Documents/TN_HanziQuiz` + `Cache` rồi mở bảng Chia sẻ gốc `@capacitor/share` (qua `FileProvider`), kèm nút **Sao chép / Dán mã JSON**. |
| **10** | Nạp file `.json.gz` từ `public/data/` bị lỗi giải nén trên Web/Vite | Web server phục vụ `.json.gz` kèm header `Content-Encoding: gzip` khiến trình duyệt tự giải nén trước; JS gọi tiếp `DecompressionStream('gzip')` gây lỗi giải nén trùng. | Kiểm tra **2 byte đầu chuẩn gzip (`0x1F 0x8B`)**: còn nén thì chạy `DecompressionStream('gzip')`, đã giải nén sẵn thì `TextDecoder` → `JSON.parse` trực tiếp. |

---

## 7. Checklist vàng cho dự án App tiếp theo

1. **Local-First (IndexedDB) + Backup JSON** là kiến trúc gọn, bền và nhanh nhất cho app học tập cá nhân.
2. **Dùng mảng quan hệ (`deckIds[]`)** ngay từ đầu nếu 1 phần tử có thể thuộc nhiều danh mục.
3. **Mọi dữ liệu lớn tĩnh (như 9.500 chữ nét viết)** nên chia thành **16–32 bucket `.json.gz`** và sinh tự động lúc build thay vì commit hàng nghìn file lẻ vào Git.
4. **Cẩn thận giới hạn từng nền tảng:** `file://` trong Electron không chạy `fetch` cục bộ; `window.speechSynthesis` trên Electron Windows phụ thuộc giọng cài trong OS; Android cần `@capacitor/app` để xử lý nút Back và `CapacitorHttp` để gọi API ngoài không dính CORS.
5. **Kiểm tra `touch-action` và khóa cuộn Modal trên màn hình `390×844`** ngay khi làm bất kỳ vùng tương tác vẽ/chạm nào.
6. **Luôn test thực tế trên môi trường đích** (Electron smoke test + Browser Desktop/Mobile QA + `android:sync`) trước khi gắn tag phát hành.
