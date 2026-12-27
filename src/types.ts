export type Gender = 'male' | 'female';
export type WuXing = '木' | '火' | '土' | '金' | '水';

/** 绑定的个人出生信息 */
export interface BirthProfile {
  /** 公历出生时间（北京时间），格式 `YYYY-MM-DD HH:mm`；只写 `YYYY-MM-DD` 视为时辰未知 */
  birth: string;
  /** 出生时辰未知：只排年、月、日三柱，不做真太阳时校正，`birth` 里的时分会被忽略 */
  hourUnknown?: boolean;
  gender: Gender;
  /** 出生地经度（东经为正）。提供后按真太阳时校正出生时刻 */
  longitude?: number;
  /** 出生地名称，仅用于展示 */
  place?: string;
}

/** 起卦、抽牌等随机操作可传入种子，便于复现和测试 */
export interface RandomOptions {
  seed?: string | number;
}
