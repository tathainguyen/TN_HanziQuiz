export interface StarterVocabSeed {
  hanzi: string;
  pinyin: string;
  meaning: string;
  sinoVietnamese: string;
  example?: string;
}

export const HSK1_STARTER_DECK = {
  name: 'HSK 1 — 20 Từ Cơ Bản (Mẫu)',
  description: 'Bộ 20 từ vựng giao tiếp tiếng Trung cơ bản để bạn trải nghiệm ngay trắc nghiệm 20 câu và xem cách viết từng nét.',
  color: '#0284c7',
  items: [
    { hanzi: '你好', pinyin: 'nǐ hǎo', meaning: 'xin chào', sinoVietnamese: 'nhĩ hảo', example: '你好，很高兴认识你！' },
    { hanzi: '谢谢', pinyin: 'xiè xie', meaning: 'cảm ơn', sinoVietnamese: 'tạ tạ', example: '谢谢你的帮助。' },
    { hanzi: '再见', pinyin: 'zài jiàn', meaning: 'tạm biệt', sinoVietnamese: 'tái kiến', example: '明天再见！' },
    { hanzi: '学习', pinyin: 'xué xí', meaning: 'học tập', sinoVietnamese: 'học tập', example: '我喜欢学习中文。' },
    { hanzi: '中国', pinyin: 'Zhōng guó', meaning: 'Trung Quốc', sinoVietnamese: 'Trung Quốc', example: '我想去中国旅游。' },
    { hanzi: '朋友', pinyin: 'péng you', meaning: 'bạn bè', sinoVietnamese: 'bằng hữu', example: '他是我的好朋友。' },
    { hanzi: '老师', pinyin: 'lǎo shī', meaning: 'giáo viên', sinoVietnamese: 'lão sư', example: '王老师教得很好。' },
    { hanzi: '学生', pinyin: 'xué sheng', meaning: 'học sinh, sinh viên', sinoVietnamese: 'học sinh', example: '我是大学生。' },
    { hanzi: '喜欢', pinyin: 'xǐ huan', meaning: 'thích', sinoVietnamese: 'hỉ hoan', example: '我很喜欢喝茶。' },
    { hanzi: '高兴', pinyin: 'gāo xìng', meaning: 'vui vẻ, phấn khởi', sinoVietnamese: 'cao hứng', example: '今天我很高兴。' },
    { hanzi: '今天', pinyin: 'jīn tiān', meaning: 'hôm nay', sinoVietnamese: 'kim thiên', example: '今天天气很好。' },
    { hanzi: '明天', pinyin: 'míng tiān', meaning: 'ngày mai', sinoVietnamese: 'minh thiên', example: '明天见！' },
    { hanzi: '时间', pinyin: 'shí jiān', meaning: 'thời gian', sinoVietnamese: 'thời gian', example: '我没有时间。' },
    { hanzi: '工作', pinyin: 'gōng zuò', meaning: 'công việc, làm việc', sinoVietnamese: 'công tác', example: '你做什么工作？' },
    { hanzi: '吃饭', pinyin: 'chī fàn', meaning: 'ăn cơm', sinoVietnamese: 'ngật phạn', example: '你吃饭了吗？' },
    { hanzi: '喝茶', pinyin: 'hē chá', meaning: 'uống trà', sinoVietnamese: 'hát trà', example: '请喝茶。' },
    { hanzi: '看见', pinyin: 'kàn jiàn', meaning: 'nhìn thấy', sinoVietnamese: 'khán kiến', example: '我看见他了。' },
    { hanzi: '听见', pinyin: 'tīng jiàn', meaning: 'nghe thấy', sinoVietnamese: 'thính kiến', example: '你听见了吗？' },
    { hanzi: '说话', pinyin: 'shuō huà', meaning: 'nói chuyện', sinoVietnamese: 'thuyết thoại', example: '请慢一点说话。' },
    { hanzi: '写字', pinyin: 'xiě zì', meaning: 'viết chữ', sinoVietnamese: 'tả tự', example: '我每天练习写字。' },
  ] satisfies StarterVocabSeed[],
};
