import type { CoverTemplate } from '../../types/editor';
import {
  IMPACT_FONT,
  SERIF_FONT,
  inferEditableFields,
  makeImage,
  makeShape,
  makeText,
} from '../factory';

function buildPersonalIP(
  id: string,
  name: string,
  platform: string,
  styleTag: string,
  width: number,
  height: number,
  background: CoverTemplate['background'],
  layers: CoverTemplate['layers'],
  tags: string[],
): CoverTemplate {
  return {
    id,
    name,
    category: 'personal-ip',
    categoryLabel: '资讯与个人IP风格',
    platform,
    styleTag,
    width,
    height,
    background,
    layers,
    tags,
    editableFields: inferEditableFields(layers),
  };
}

export const PERSONAL_IP_TEMPLATES: CoverTemplate[] = [
  // 41. 人物访谈
  buildPersonalIP(
    'ip-01-interview',
    '人物访谈',
    'B站',
    '深度对谈封面',
    1920,
    1080,
    { type: 'solid', color: '#0E1525' },
    [
      makeImage('i1', '受访嘉宾人像', 980, 0, 940, 1080, {
        placeholderLabel: '上传嘉宾半身肖像照片',
        placeholderBg: '#1E293B',
        zIndex: 2,
        role: 'productImage',
      }),
      makeShape('s1', '左侧暗色渐变底', 'rect', 0, 0, 1040, 1080, '#0E1525', { zIndex: 3 }),
      makeShape('s2', '引号装饰块', 'roundedRect', 96, 110, 120, 16, '#1A6BFF', { zIndex: 5, borderRadius: 8, themeSlot: 'primary' }),
      makeText('t1', '栏目标签', '深度人物对谈 · INTERVIEW EP.12', 96, 152, 860, 56, {
        fontSize: 32,
        fontWeight: 700,
        color: '#60A5FA',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '“做了十年实体工厂，\n我为什么决定全面\n转向内容获客？”', 96, 260, 880, 420, {
        fontFamily: SERIF_FONT,
        fontSize: 82,
        fontWeight: 800,
        color: '#FFFFFF',
        lineHeight: 1.32,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s3', '嘉宾铭牌条', 'roundedRect', 96, 770, 740, 176, '#162544', { zIndex: 5, borderRadius: 16, strokeColor: '#2563EB', strokeWidth: 2 }),
      makeText('t3', '嘉宾姓名', '林志远 · 某系统门窗品牌创始人', 136, 804, 660, 56, {
        fontSize: 38,
        fontWeight: 800,
        color: '#FFFFFF',
      }, { zIndex: 7, role: 'authorName' }),
      makeText('t4', '副标题', '实录：从0搭建企业短视频团队的真实踩坑与增长数据', 136, 872, 660, 54, {
        fontSize: 28,
        fontWeight: 500,
        color: '#CBD5E1',
      }, { zIndex: 7, role: 'subtitle' }),
    ],
    ['人物访谈', '对话', '16:9', 'B站YouTube'],
  ),

  // 42. 热点资讯
  buildPersonalIP(
    'ip-02-hot-news',
    '热点资讯',
    '小红书',
    '财经新闻早报',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeShape('s1', '报头深蓝条', 'rect', 0, 0, 1080, 180, '#0F1D3A', { zIndex: 2, themeSlot: 'secondary' }),
      makeText('t1', '报头名', '行业前沿速递 · DAILY BRIEF', 64, 58, 640, 60, {
        fontSize: 40,
        fontWeight: 900,
        color: '#FFFFFF',
        letterSpacing: 2,
      }, { zIndex: 6, role: 'brandName', themeSlot: 'textOnPrimary' }),
      makeText('t2', '日期期号', '今日必看', 780, 56, 236, 62, {
        fontSize: 32,
        fontWeight: 800,
        color: '#FFFFFF',
        backgroundColor: '#1A6BFF',
        backgroundRadius: 8,
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeImage('i1', '新闻主图', 64, 224, 952, 480, {
        borderRadius: 14,
        placeholderLabel: '上传资讯配图 / 发布会现场图',
        placeholderBg: '#E6EEF9',
        zIndex: 4,
        role: 'productImage',
      }),
      makeText('t3', '主标题', 'AI工具进入本地化时代：创作者隐私与效率迎来双拐点', 64, 750, 952, 230, {
        fontSize: 66,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.3,
        highlightKeywords: ['本地化时代', '双拐点'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s2', '导语框', 'roundedRect', 64, 1020, 952, 260, '#F4F8FF', { zIndex: 3, borderRadius: 16, themeSlot: 'surface' }),
      makeText('t4', '核心导语', '· 核心变化：越来越多轻量创作软件支持纯本地离线处理\n· 行业影响：企业素材不外泄，出图速度与成本同步优化\n· 行动建议：尽早建立属于自己的标准化视觉素材库', 100, 1054, 880, 200, {
        fontSize: 32,
        fontWeight: 600,
        color: '#334155',
        lineHeight: 1.75,
      }, { zIndex: 6, role: 'subtitle' }),
      makeText('t5', '底栏', '每日1分钟 · 掌握行业新趋势', 64, 1330, 952, 50, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'authorName' }),
    ],
    ['热点资讯', '早报', '行业新闻', '小红书'],
  ),

  // 43. 行业观察
  buildPersonalIP(
    'ip-03-industry-insight',
    '行业观察',
    '小红书',
    '智库研究报告风',
    1080,
    1440,
    { type: 'solid', color: '#F5F7FA' },
    [
      makeShape('s1', '顶部深蓝装饰角', 'rect', 64, 64, 140, 14, '#1A6BFF', { zIndex: 4, themeSlot: 'primary' }),
      makeText('t1', '报告编号', 'INDUSTRY INSIGHT  /  2026 行业深度观察', 64, 106, 952, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#475569',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'tag' }),
      makeText('t2', '主标题', '2026 家居建材行业\n正在发生的 3 个\n结构性变化', 64, 198, 952, 340, {
        fontFamily: SERIF_FONT,
        fontSize: 88,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.28,
        highlightKeywords: ['3 个'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s2', '核心洞察蓝卡', 'roundedRect', 64, 600, 952, 540, '#0F1D3A', { zIndex: 4, borderRadius: 20, themeSlot: 'secondary' }),
      makeText('t3', '洞察要点', '01  从拼低价转向拼透明交付与细节可视化\n\n02  同城本地搜索与短视频案例成核心入口\n\n03  具备标准化内容产能的商家正在拉开差距', 112, 668, 856, 420, {
        fontSize: 38,
        fontWeight: 700,
        color: '#F8FAFC',
        lineHeight: 1.75,
        highlightKeywords: ['01', '02', '03'],
        highlightColor: '#38BDF8',
      }, { zIndex: 7, role: 'body', themeSlot: 'textOnPrimary' }),
      makeText('t4', '底部署名', '观察员：自媒体视觉工坊研究院', 64, 1226, 952, 54, {
        fontSize: 34,
        fontWeight: 700,
        color: '#0F1D3A',
      }, { zIndex: 6, role: 'authorName' }),
      makeText('t5', '副说明', '欢迎在评论区分享你所在城市的真实体感', 64, 1294, 952, 48, {
        fontSize: 30,
        fontWeight: 500,
        color: '#64748B',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['行业观察', '深度报告', 'B2B思考', '知性专业'],
  ),

  // 44. 个人观点
  buildPersonalIP(
    'ip-04-personal-opinion',
    '个人观点',
    '小红书',
    '金句大字观点',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeShape('s1', '大引号背景', 'speechBubble', 72, 110, 210, 170, '#EFF6FF', { zIndex: 2, borderRadius: 28 }),
      makeText('t0', '引号', '“', 110, 96, 140, 170, {
        fontFamily: SERIF_FONT,
        fontSize: 180,
        fontWeight: 900,
        color: '#1A6BFF',
      }, { zIndex: 4, themeSlot: 'primary' }),
      makeText('t1', '主标题观点', '不要等准备到\n100分才发内容，\n先发够50条再优化。', 84, 326, 912, 500, {
        fontSize: 92,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.36,
        highlightKeywords: ['先发够50条'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s2', '分割短线', 'rect', 84, 886, 160, 10, '#1A6BFF', { zIndex: 5, themeSlot: 'primary' }),
      makeText('t2', '观点延伸', '完美主义是创作者最大的隐形杀手，真实市场的反馈远比闭门打磨更有价值。', 84, 938, 912, 180, {
        fontSize: 38,
        fontWeight: 500,
        color: '#475569',
        lineHeight: 1.62,
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeImage('i1', '博主头像', 84, 1200, 120, 120, {
        cropShape: 'circle',
        borderColor: '#1A6BFF',
        borderWidth: 4,
        placeholderLabel: '头像',
        placeholderBg: '#DBEAFE',
        zIndex: 6,
        role: 'brandLogo',
      }),
      makeText('t3', '博主名称', '陈默 · 个人IP实战笔记', 232, 1216, 680, 48, {
        fontSize: 36,
        fontWeight: 800,
        color: '#0F1D3A',
      }, { zIndex: 7, role: 'authorName' }),
      makeText('t4', '博主简介', '每周分享真实可复用的内容增长与产品化思考', 232, 1272, 740, 44, {
        fontSize: 28,
        fontWeight: 500,
        color: '#64748B',
      }, { zIndex: 7, role: 'tag' }),
    ],
    ['个人观点', '金句', '个人IP', '小红书'],
  ),

  // 45. 口播视频封面 (9:16 抖音/视频号)
  buildPersonalIP(
    'ip-05-talking-head',
    '口播视频封面',
    '抖音',
    '竖屏口播爆款',
    1080,
    1920,
    { type: 'solid', color: '#0F172A' },
    [
      makeImage('i1', '口播人物全屏照', 0, 0, 1080, 1920, {
        placeholderLabel: '上传竖屏人物口播定格画面',
        placeholderBg: '#1E293B',
        zIndex: 1,
        role: 'productImage',
      }),
      makeShape('s1', '底部暗色渐变遮罩', 'rect', 0, 1020, 1080, 900, 'rgba(11, 22, 44, 0.84)', { zIndex: 2 }),
      makeText('t1', '顶部身份标签', '10年实战主理人 · 说真话', 72, 230, 560, 74, {
        fontSize: 34,
        fontWeight: 800,
        color: '#FFFFFF',
        backgroundColor: 'rgba(26, 107, 255, 0.92)',
        backgroundRadius: 10,
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题大字', '为什么越贵的房子\n越注重这3处细节？', 72, 1110, 880, 290, {
        fontSize: 94,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.28,
        strokeColor: '#0F1D3A',
        strokeWidth: 4,
        highlightKeywords: ['这3处细节'],
        highlightColor: '#38BDF8',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t3', '副标题', '看完这条视频，帮你立省 3 万元隐形预算', 72, 1430, 860, 82, {
        fontSize: 40,
        fontWeight: 700,
        color: '#E2E8F0',
      }, { zIndex: 7, role: 'subtitle' }),
      makeText('t4', '底部口播署名', '@主理人名字  ·  点击主页看合集', 72, 1554, 780, 56, {
        fontSize: 32,
        fontWeight: 600,
        color: '#93C5FD',
      }, { zIndex: 7, role: 'authorName', themeSlot: 'accent' }),
    ],
    ['口播封面', '抖音9:16', '视频号', '避让安全区'],
  ),

  // 46. 商业分析
  buildPersonalIP(
    'ip-06-business-analysis',
    '商业分析',
    '小红书',
    '商业财经拆解',
    1080,
    1440,
    { type: 'solid', color: '#0B1324' },
    [
      makeShape('s1', '顶部金蓝细条', 'rect', 0, 0, 1080, 18, '#1A6BFF', { zIndex: 3, themeSlot: 'primary' }),
      makeText('t1', '栏目标签', 'BUSINESS CASE · 商业案例拆解', 72, 76, 760, 48, {
        fontSize: 30,
        fontWeight: 700,
        color: '#60A5FA',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '小而美门店年营收\n翻倍背后的\n商业模型拆解', 72, 154, 936, 360, {
        fontSize: 88,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.26,
        highlightKeywords: ['商业模型'],
        highlightColor: '#38BDF8',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      // 3 KPI Boxes
      makeShape('k1', '指标卡1', 'roundedRect', 72, 570, 294, 240, '#162544', { zIndex: 4, borderRadius: 16, strokeColor: '#2563EB', strokeWidth: 2 }),
      makeText('kt1', 'KPI1', '+68%\n复购率提升', 88, 624, 262, 150, { fontSize: 44, fontWeight: 900, color: '#38BDF8', align: 'center', lineHeight: 1.4 }, { zIndex: 6 }),

      makeShape('k2', '指标卡2', 'roundedRect', 393, 570, 294, 240, '#162544', { zIndex: 4, borderRadius: 16, strokeColor: '#2563EB', strokeWidth: 2 }),
      makeText('kt2', 'KPI2', '3.2×\n客单价升级', 409, 624, 262, 150, { fontSize: 44, fontWeight: 900, color: '#FFFFFF', align: 'center', lineHeight: 1.4 }, { zIndex: 6 }),

      makeShape('k3', '指标卡3', 'roundedRect', 714, 570, 294, 240, '#162544', { zIndex: 4, borderRadius: 16, strokeColor: '#2563EB', strokeWidth: 2 }),
      makeText('kt3', 'KPI3', '-40%\n获客成本', 730, 624, 262, 150, { fontSize: 44, fontWeight: 900, color: '#60A5FA', align: 'center', lineHeight: 1.4 }, { zIndex: 6 }),

      makeShape('s2', '框架总结盒', 'roundedRect', 72, 858, 936, 360, '#111E38', { zIndex: 4, borderRadius: 18 }),
      makeText('t3', '商业拆解摘要', '核心三板斧：\n1. 引流品可视化：用直观对比图建立信任\n2. 利润品标准化：清晰套餐减少决策阻力\n3. 私域口碑化：用交付案例持续带动老带新', 112, 902, 856, 280, {
        fontSize: 34,
        fontWeight: 600,
        color: '#E2E8F0',
        lineHeight: 1.75,
      }, { zIndex: 7, role: 'body' }),
      makeText('t4', '底部署名', '商业分析专栏 · 模板数字可自由替换为真实案例', 72, 1290, 936, 52, {
        fontSize: 28,
        fontWeight: 500,
        color: '#94A3B8',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['商业分析', 'KPI卡片', '案例拆解', '深蓝科技'],
  ),

  // 47. 个人成长
  buildPersonalIP(
    'ip-07-personal-growth',
    '个人成长',
    '小红书',
    '清透极简成长',
    1080,
    1440,
    { type: 'solid', color: '#F4F8FF' },
    [
      makeShape('s1', '中心白卡', 'roundedRect', 68, 72, 944, 1296, '#FFFFFF', {
        zIndex: 2,
        borderRadius: 24,
        shadowColor: 'rgba(15, 29, 58, 0.07)',
        shadowBlur: 32,
        shadowOffsetY: 12,
        themeSlot: 'surface',
      }),
      makeText('t1', '标签', 'PERSONAL GROWTH  ·  自律与复利', 120, 144, 840, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#1A6BFF',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '坚持早起和写作\n第100天，\n我的生活发生了什么', 120, 224, 840, 340, {
        fontFamily: SERIF_FONT,
        fontSize: 78,
        fontWeight: 800,
        color: '#0F1D3A',
        lineHeight: 1.32,
        highlightKeywords: ['第100天'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeImage('i1', '生活记录插图', 120, 610, 840, 440, {
        borderRadius: 16,
        placeholderLabel: '上传书桌 / 咖啡 / 笔记本实拍图',
        placeholderBg: '#EAF2FF',
        zIndex: 5,
        role: 'productImage',
      }),
      makeText('t3', '副标题', '没有奇迹，只有每天多往前推进 1% 的笃定感。', 120, 1106, 840, 110, {
        fontSize: 36,
        fontWeight: 500,
        color: '#475569',
        lineHeight: 1.55,
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeText('t4', '署名', '记录者 · @成长日记', 120, 1260, 840, 50, {
        fontSize: 30,
        fontWeight: 700,
        color: '#0F1D3A',
      }, { zIndex: 7, role: 'authorName' }),
    ],
    ['个人成长', '书桌美学', '温柔清爽', '小红书'],
  ),

  // 48. 课程宣传
  buildPersonalIP(
    'ip-08-course-promo',
    '课程宣传',
    '小红书',
    '训练营海报风',
    1080,
    1440,
    { type: 'solid', color: '#0F1D3A' },
    [
      makeShape('s1', '顶部蓝带', 'rect', 0, 0, 1080, 104, '#1A6BFF', { zIndex: 3, themeSlot: 'primary' }),
      makeText('t1', '期数标签', '2026 实战训练营 · 小班直播 + 作业点评', 64, 28, 952, 50, {
        fontSize: 32,
        fontWeight: 800,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题', '自媒体视觉设计与\n高转化内容实战课', 64, 166, 952, 220, {
        fontSize: 80,
        fontWeight: 900,
        color: '#FFFFFF',
        align: 'center',
        lineHeight: 1.26,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t3', '副标题', '7天掌握爆款封面结构 + 电商长图 + 品牌视觉统一方法论', 64, 404, 952, 60, {
        fontSize: 32,
        fontWeight: 500,
        color: '#93C5FD',
        align: 'center',
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'accent' }),

      makeShape('s2', '讲师介绍白卡', 'roundedRect', 64, 512, 952, 340, '#FFFFFF', { zIndex: 4, borderRadius: 20, themeSlot: 'surface' }),
      makeImage('i1', '讲师头像', 108, 562, 240, 240, {
        cropShape: 'circle',
        borderColor: '#1A6BFF',
        borderWidth: 5,
        placeholderLabel: '讲师形象照',
        placeholderBg: '#DBEAFE',
        zIndex: 6,
        role: 'productImage',
      }),
      makeText('t4', '讲师信息', '主讲导师：林川\n· 8年资深品牌视觉与电商设计总监\n· 累计服务 200+ 自媒体与实体企业\n· 擅长零基础可落地的模板化出图体系', 388, 566, 590, 240, {
        fontSize: 32,
        fontWeight: 700,
        color: '#0F1D3A',
        lineHeight: 1.65,
        highlightKeywords: ['林川'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 7, role: 'authorName' }),

      makeShape('s3', '大纲模块', 'roundedRect', 64, 892, 952, 270, '#162544', { zIndex: 4, borderRadius: 18 }),
      makeText('t5', '课程亮点', '✓  12节高清录播 + 2次直播改稿\n✓  赠送 50 套可商用可编辑封面模板\n✓  学员专属素材库与 1 对 1 结营复盘', 112, 938, 856, 190, {
        fontSize: 34,
        fontWeight: 700,
        color: '#F8FAFC',
        lineHeight: 1.75,
        highlightKeywords: ['✓'],
        highlightColor: '#38BDF8',
      }, { zIndex: 7, role: 'body' }),

      makeShape('s4', '底部报名条', 'roundedRect', 64, 1210, 952, 150, '#1A6BFF', { zIndex: 5, borderRadius: 18, themeSlot: 'primary' }),
      makeText('t6', '价格报名', '早鸟优惠价 ¥299   |   名额有限 · 立即咨询报名', 96, 1258, 888, 60, {
        fontSize: 38,
        fontWeight: 900,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 8, role: 'price', themeSlot: 'textOnPrimary' }),
    ],
    ['课程宣传', '训练营海报', '知识付费', '讲师介绍'],
  ),

  // 49. 知识分享
  buildPersonalIP(
    'ip-09-knowledge-share',
    '知识分享',
    '小红书',
    '卡片式知识库',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeShape('s1', '顶部蓝底色块', 'roundedRect', 56, 56, 968, 410, '#1A6BFF', { zIndex: 2, borderRadius: 24, themeSlot: 'primary' }),
      makeText('t1', '标签', 'KNOWLEDGE CARD · 每天学透一个概念', 108, 108, 864, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#DBEAFE',
        letterSpacing: 2,
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题', '什么是「视觉层级」？\n3分钟学会让读者\n一眼抓住重点', 108, 174, 864, 260, {
        fontSize: 70,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.28,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textOnPrimary' }),

      makeText('t3', '核心概念块', '核心定义', 72, 520, 240, 56, {
        fontSize: 34,
        fontWeight: 800,
        color: '#1A6BFF',
      }, { zIndex: 6, themeSlot: 'primary' }),
      makeText('t4', '概念正文', '通过字号对比、字重强弱、颜色聚焦与空间留白，引导观众视线按「主标题 → 重点词 → 副标题 → 行动引导」顺序阅读。', 72, 588, 936, 200, {
        fontSize: 38,
        fontWeight: 600,
        color: '#0F1D3A',
        lineHeight: 1.65,
      }, { zIndex: 7, role: 'body' }),

      makeShape('s2', '实操公式盒', 'roundedRect', 72, 840, 936, 360, '#F4F8FF', {
        zIndex: 3,
        borderRadius: 20,
        strokeColor: '#BFDBFE',
        strokeWidth: 3,
        themeSlot: 'surface',
      }),
      makeText('t5', '公式标题', '新手直接套用的字号比例公式', 112, 886, 856, 54, {
        fontSize: 36,
        fontWeight: 800,
        color: '#0F1D3A',
      }, { zIndex: 6 }),
      makeText('t6', '公式详情', '主标题字号 = 100%  （最大最粗，一眼辨识）\n副标题字号 = 45%   （补充背景，降低饱和度）\n标签/落款  = 30%   （安静收尾，不抢主体）', 112, 962, 856, 200, {
        fontSize: 34,
        fontWeight: 700,
        color: '#334155',
        lineHeight: 1.85,
        highlightKeywords: ['100%', '45%', '30%'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 7, role: 'subtitle' }),
      makeText('t7', '底部署名', '知识卡片库 · 自媒体视觉工坊', 72, 1280, 936, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'brandName' }),
    ],
    ['知识分享', '视觉卡片', '概念科普', '小红书'],
  ),

  // 50. 专业测评
  buildPersonalIP(
    'ip-10-pro-review',
    '专业测评',
    '小红书',
    '硬核横评评分卡',
    1080,
    1440,
    { type: 'solid', color: '#F5F7FA' },
    [
      makeShape('s1', '顶部深蓝标头', 'rect', 0, 0, 1080, 220, '#0F1D3A', { zIndex: 2, themeSlot: 'secondary' }),
      makeText('t1', '标签', 'LAB REVIEW · 自费实测不恰饭', 64, 46, 620, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#38BDF8',
        letterSpacing: 2,
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '深度实测：这款旗舰值不值得买？', 64, 106, 952, 86, {
        fontSize: 58,
        fontWeight: 900,
        color: '#FFFFFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textOnPrimary' }),

      makeImage('i1', '被测产品大图', 64, 260, 620, 480, {
        borderRadius: 18,
        placeholderLabel: '上传实测产品实拍图',
        placeholderBg: '#DCE8F8',
        zIndex: 4,
        role: 'productImage',
      }),
      makeShape('s2', '右侧综合评分卡', 'roundedRect', 716, 260, 300, 480, '#1A6BFF', { zIndex: 5, borderRadius: 18, themeSlot: 'primary' }),
      makeText('sc1', '评分区标', '综合评分', 716, 316, 300, 48, { fontSize: 32, fontWeight: 700, color: '#DBEAFE', align: 'center' }, { zIndex: 7 }),
      makeText('sc2', '主分数', '9.2', 716, 390, 300, 160, { fontFamily: IMPACT_FONT, fontSize: 132, fontWeight: 900, color: '#FFFFFF', align: 'center' }, { zIndex: 7, role: 'number', themeSlot: 'textOnPrimary' }),
      makeText('sc3', '满分说明', '/ 10.0 分\n推荐入手', 716, 574, 300, 110, { fontSize: 32, fontWeight: 700, color: '#FFFFFF', align: 'center', lineHeight: 1.5 }, { zIndex: 7 }),

      makeShape('s3', '分项评分面板', 'roundedRect', 64, 780, 952, 460, '#FFFFFF', { zIndex: 3, borderRadius: 18, strokeColor: '#E2E8F0', strokeWidth: 2, themeSlot: 'surface' }),
      makeText('r1', '分项1', '做工质感   ★★★★☆   9.0\n\n核心性能   ★★★★★   9.5\n\n使用体验   ★★★★★   9.3\n\n综合性价比 ★★★★☆   8.8', 112, 832, 856, 360, {
        fontSize: 38,
        fontWeight: 700,
        color: '#0F1D3A',
        lineHeight: 1.55,
        highlightKeywords: ['9.0', '9.5', '9.3', '8.8', '★★★★★', '★★★★☆'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 6, role: 'body' }),

      makeShape('s4', '底部结论条', 'roundedRect', 64, 1276, 952, 108, '#0F1D3A', { zIndex: 4, borderRadius: 14, themeSlot: 'secondary' }),
      makeText('t3', '一句话结论', '一句话结论：预算充足追求省心耐用，可直接闭眼选', 96, 1308, 888, 48, {
        fontSize: 32,
        fontWeight: 700,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textOnPrimary' }),
    ],
    ['专业测评', '评分卡', '产品横评', '小红书'],
  ),
];
