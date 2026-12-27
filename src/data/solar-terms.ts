export interface SolarTerm {
  name: string;
  /** 常见起始日（月-日），不同年份可能相差一两天 */
  start: string;
  season: '春' | '夏' | '秋' | '冬';
  /** 这个节气的意象 */
  image: string;
  /** 由物候引申的性格词，供轻量玩法使用 */
  trait: string;
}

/** 二十四节气，按公历日期排列 */
export const SOLAR_TERMS: SolarTerm[] = [
  { name: '小寒', start: '01-05', season: '冬', image: '雁北乡', trait: '耐得住' },
  { name: '大寒', start: '01-20', season: '冬', image: '水泽腹坚', trait: '沉得下' },
  { name: '立春', start: '02-04', season: '春', image: '东风解冻', trait: '爱开头' },
  { name: '雨水', start: '02-19', season: '春', image: '草木萌动', trait: '会滋养' },
  { name: '惊蛰', start: '03-05', season: '春', image: '桃始华', trait: '有冲劲' },
  { name: '春分', start: '03-20', season: '春', image: '玄鸟至', trait: '讲平衡' },
  { name: '清明', start: '04-04', season: '春', image: '桐始华', trait: '看得清' },
  { name: '谷雨', start: '04-20', season: '春', image: '萍始生', trait: '有耐心' },
  { name: '立夏', start: '05-05', season: '夏', image: '蝼蝈鸣', trait: '热络' },
  { name: '小满', start: '05-21', season: '夏', image: '苦菜秀', trait: '懂分寸' },
  { name: '芒种', start: '06-05', season: '夏', image: '螳螂生', trait: '闲不住' },
  { name: '夏至', start: '06-21', season: '夏', image: '蝉始鸣', trait: '明亮' },
  { name: '小暑', start: '07-07', season: '夏', image: '温风至', trait: '热心' },
  { name: '大暑', start: '07-22', season: '夏', image: '腐草为萤', trait: '浓烈' },
  { name: '立秋', start: '08-07', season: '秋', image: '凉风至', trait: '收放自如' },
  { name: '处暑', start: '08-23', season: '秋', image: '禾乃登', trait: '会收尾' },
  { name: '白露', start: '09-07', season: '秋', image: '鸿雁来', trait: '细腻' },
  { name: '秋分', start: '09-23', season: '秋', image: '水始涸', trait: '公道' },
  { name: '寒露', start: '10-08', season: '秋', image: '菊有黄华', trait: '有主见' },
  { name: '霜降', start: '10-23', season: '秋', image: '草木黄落', trait: '断得清' },
  { name: '立冬', start: '11-07', season: '冬', image: '水始冰', trait: '稳得住' },
  { name: '小雪', start: '11-22', season: '冬', image: '虹藏不见', trait: '内敛' },
  { name: '大雪', start: '12-07', season: '冬', image: '虎始交', trait: '外冷内热' },
  { name: '冬至', start: '12-21', season: '冬', image: '蚯蚓结', trait: '静中有劲' },
];
