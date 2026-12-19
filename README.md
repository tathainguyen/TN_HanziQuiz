# 🌊 TN HanziQuiz — Ứng Dụng Học Từ Vựng & Luyện Viết Chữ Hán (PC & Mobile)

[![React](https://img.shields.io/badge/React-19-0284c7?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-0369a1?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-0ea5e9?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0284c7?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-0d9488)](https://web.dev/progressive-web-apps/)

**TN HanziQuiz** là ứng dụng học tiếng Trung đa nền tảng (chạy mượt trên cả **PC** và **Mobile** dưới dạng Responsive Web App + PWA), hoạt động **100% Local-First** (không cần server hay cơ sở dữ liệu đám mây). Ứng dụng tập trung vào 3 trụ cột cốt lõi: **Quản lý từ vựng thông minh**, **Trắc nghiệm đa chiều chống học vẹt**, và **Xem nét / Tập viết chữ Hán kiểu Hanzii**.

---

## ✨ Tính năng chính

### 1. 📚 Quản lý bộ từ vựng & Nhập liệu thông minh
- Tổ chức từ vựng theo từng bộ (**Deck**) theo bài học, chủ đề hoặc cấp độ HSK; đi kèm sẵn bộ mẫu **20 từ HSK 1**.
- **Nhập nhanh hàng loạt (Bulk Import):** Dán trực tiếp 20+ từ từ Excel / Google Sheets / Notepad (hỗ trợ các dấu tách `|`, `Tab`, `;`, `,`).
- **Tự động điền Pinyin & Chuyển dấu thanh điệu:**
  - Chỉ cần nhập 2 cột `Chữ Hán | Nghĩa` — app tự động sinh Pinyin nhờ `pinyin-pro`.
  - Gõ thanh điệu bằng số (ví dụ `ni3 hao3`, `lv4 cha2`) tự động chuyển thành `nǐ hǎo`, `lǜ chá`.
- **Phát âm tiếng Trung (TTS):** Nghe phát âm chuẩn `zh-CN` ngay tại danh sách từ, màn hình trắc nghiệm và màn hình tập viết.

### 2. 🎯 Trắc nghiệm đa chiều & Chống học vẹt
- **10 chế độ hỏi – đáp linh hoạt:**
  - Hỏi `Chữ Hán` → Chọn `Pinyin + Nghĩa`, `Pinyin`, hoặc `Nghĩa Việt`.
  - Hỏi `Pinyin` → Chọn `Chữ Hán`, `Chữ Hán + Nghĩa`, hoặc `Nghĩa Việt`.
  - Hỏi `Nghĩa Việt` → Chọn `Chữ Hán`, `Pinyin`, hoặc `Chữ Hán + Pinyin`.
  - **Chế độ Hỗn hợp ngẫu nhiên (Mixed Mode):** Tự động đổi kiểu hỏi ở mỗi câu để não phản xạ đa chiều.
- **Đảo thứ tự khoa học:** Sử dụng thuật toán **Fisher-Yates Shuffle** (đảm bảo vòng làm lại không lặp lại thứ tự cũ), kết hợp đảo ngẫu nhiên vị trí 4 đáp án A/B/C/D.
- **Đáp án nhiễu thông minh (Smart Distractors):** Ưu tiên ghép các đáp án sai có **cùng số lượng chữ Hán** với đáp án đúng để tránh đoán mò theo độ dài từ.
- **Phản hồi tức thì & Ôn từ sai:** Chấm đúng/sai ngay, xem giải thích + mở xem cách viết chữ Hán ngay tại câu vừa làm; cuối bài có nút **"Ôn lại riêng các từ vừa sai"**.

### 3. ✍️ Xem thứ tự nét & Tập viết chữ Hán (học hỏi từ Hanzii)
- **Tự động tách từ ghép thành từng chữ đơn** (ví dụ `学习` → tab `学` và `习`).
- **Khung chữ Mễ (米字格)** tông xanh biển dịu mắt giúp căn bố cục chuẩn.
- Điều khiển đầy đủ: Phát/Tạm dừng animation, chạy **từng nét một**, chỉnh tốc độ (`0.5x`, `1x`, `1.8x`), bật/tắt nét mờ nền, **tô màu bộ thủ**, và **dải minh họa thứ tự từng nét (`1 → N`)**.
- **Chế độ Tập viết tương tác:** Dùng chuột (PC) hoặc ngón tay (Mobile) vẽ trực tiếp lên khung, chấm đúng/sai từng nét và tự nháy gợi ý nếu vẽ nhầm.

### 4. 💾 Chạy Local 100% & Đồng bộ PC ↔ Mobile bằng JSON
- Lưu dữ liệu trực tiếp trên thiết bị (IndexedDB thông qua Dexie.js) — tốc độ tức thì, riêng tư tuyệt đối, không cần dựng backend hay database ngoài.
- Khi đổi máy hoặc chuyển dữ liệu giữa **PC ↔ Điện thoại**, chỉ cần **Xuất file `.json`** và **Nhập lại** (hỗ trợ gộp dữ liệu an toàn).

---

## 🎨 Hệ thống màu sắc khoa học (Ocean Calm Palette)

Ứng dụng sử dụng bảng màu **Xanh biển dịu mắt** theo tỷ lệ **60 – 30 – 10** để hạn chế mỏi mắt khi ôn tập lâu:
- **60% Nền sương xanh trung tính (`#f3f7fb` / `#ffffff` / `slate`):** Giảm độ chói gắt so với nền trắng tinh hoặc tông đỏ nóng.
- **30% Xanh biển chủ đạo (`#0284c7` / `#0369a1`):** Tạo cảm giác điềm tĩnh, tập trung cao khi đọc chữ Hán và Pinyin.
- **10% Màu ngữ nghĩa chức năng:** Chỉ giữ `emerald` cho đáp án đúng / mức độ thuộc và `rose` cho đáp án sai / thao tác xóa.

---

## 🏗️ Kiến trúc mở (Modular Architecture)

Dự án được thiết kế tách biệt rõ từng lớp để dễ dàng bổ sung chế độ học mới (Flashcard, Nghe, Gõ từ, SRS...) mà không xung đột mã nguồn cũ:

```text
src/
├── core/                      # Lõi thuần TypeScript (không phụ thuộc UI)
│   ├── interfaces/            # Repository & Plugin interfaces
│   ├── models/                # Schema Deck, VocabItem (sẵn trường SRS), QuizConfig
│   └── utils/                 # Fisher-Yates shuffle, Pinyin converter, Bulk parser
├── services/                  # Tầng dịch vụ độc lập (Adapter Pattern)
│   ├── audio/                 # Web Speech API TTS (zh-CN)
│   ├── seed/                  # Bộ từ mẫu 20 từ HSK 1 (seed idempotent)
│   └── storage/               # IndexedDB (Dexie) + Backup/Restore JSON
├── modules/                   # Các module tính năng tách biệt
│   ├── decks/                 # Quản lý bộ từ, thêm/sửa/xóa, Bulk Import
│   ├── hanzi-writer/          # Xem nét chữ & Tập viết tương tác kiểu Hanzii
│   ├── quiz/                  # Engine tạo đề trắc nghiệm & giao diện làm bài
│   └── settings/              # Thống kê, Xuất/Nhập JSON, hướng dẫn PWA
├── shared/                    # UI components tái sử dụng (Modal, SpeakButton)
└── App.tsx                    # Responsive Shell (PC Sidebar + Mobile Bottom Nav)
```

---

## 🚀 Cài đặt & Chạy dự án

### Yêu cầu môi trường
- **Node.js** `>= 18` (khuyến nghị Node.js `v20+` hoặc `v24+`)
- **npm** (đi kèm Node.js)

### Chạy môi trường phát triển (PC & Mobile cùng Wi-Fi)

```bash
# 1. Clone dự án
git clone https://github.com/tathainguyen/TN_HanziQuiz.git
cd TN_HanziQuiz

# 2. Cài đặt thư viện
npm install

# 3. Chạy dev server (tự mở host mạng LAN)
npm run dev
```

- **Trên PC:** Mở `http://localhost:5173`
- **Trên Điện thoại (cùng Wi-Fi với PC):** Mở địa chỉ **Network** hiển thị trên terminal (ví dụ `http://192.168.x.x:5173`), sau đó chọn **"Thêm vào màn hình chính" (Add to Home Screen)** để cài đặt như ứng dụng native (PWA).

### Build bản Production

```bash
npm run build
npm run preview
```

---

## ⌨️ Phím tắt nhanh trên PC (khi làm trắc nghiệm)

| Phím | Chức năng |
| :--- | :--- |
| `1`, `2`, `3`, `4` | Chọn nhanh đáp án A, B, C, D |
| `Enter` hoặc `Space` | Chuyển sang câu tiếp theo (sau khi trả lời) |
| `W` | Mở nhanh khung xem cách viết chữ Hán của câu hiện tại |
| `Esc` | Đóng cửa sổ / modal đang mở |

---

## 📄 Giấy phép & Dữ liệu

- Mã nguồn phát triển cho mục đích học tập cá nhân và mở rộng cộng đồng.
- Dữ liệu nét vẽ chữ Hán sử dụng thư viện mã nguồn mở [Hanzi Writer](https://hanziwriter.org/) & [Make Me a Hanzi](https://github.com/skishore/makemeahanzi).
