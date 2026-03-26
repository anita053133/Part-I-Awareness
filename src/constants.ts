export const CATEGORIES = {
  INTRINSIC: '內在價值',
  INTERPERSONAL: '人際關係',
  LIFESTYLE: '生活風格',
  MATERIAL: '物質條件',
} as const;

export const VALUES_DATA = {
  [CATEGORIES.INTRINSIC]: ['智慧', '成長', '勇氣', '誠實', '自律', '負責', '意義', '好奇', '專注', '韌性', '自信', '謙虛'],
  [CATEGORIES.INTERPERSONAL]: ['家庭', '信任', '團隊', '尊重', '愛', '同理', '分享', '歸屬', '貼心', '感恩', '利他', '友誼'],
  [CATEGORIES.LIFESTYLE]: ['自由', '平衡', '健康', '冒險', '穩定', '彈性', '探索', '活力', '快樂', '多元', '美感', '品質'],
  [CATEGORIES.MATERIAL]: ['財富', '名聲', '專業', '影響力', '效率', '權力', '目標', '競爭', '創新', '社會地位', '職涯晉升', '物質保障'],
};

export const ALL_VALUES = Object.values(VALUES_DATA).flat();

export const getValueCategory = (value: string): string => {
  for (const [category, values] of Object.entries(VALUES_DATA)) {
    if (values.includes(value)) return category;
  }
  return '未知';
};

export const COLORS = {
  primary: '#A3B18A', // 內在價值
  secondary: '#E07A5F', // 人際關係
  accent: '#F2CC8F', // 生活風格
  warm: '#3D5A80', // 物質條件
  dark: '#2C3E50', // 深藍 (文字/背景)
  bg: '#FAF9F6', // 背景色
};
