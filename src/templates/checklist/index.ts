import type { CoverTemplate } from '../../types/editor';
import {
  IMPACT_FONT,
  MONO_FONT,
  inferEditableFields,
  makeShape,
  makeText,
} from '../factory';

function buildChecklist(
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
    category: 'checklist',
    categoryLabel: '清单干货风格',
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

export const CHECKLIST_TEMPLATES: CoverTemplate[] = [
  // 21. 3个技巧
  buildChecklist(
    'check-01-3-tips',
    '3个技巧',
    '小红书',
    '三步卡片流',
    1080,
    1440,
    { type: 'solid', color: '#F4F8FF' },
    [
      makeText('t1', '标签', '实操技巧 · 建议先存后看', 72, 74, 580, 52, {
        fontSize: 32,
        fontWeight: 700,
        color: '#1A6BFF',
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '拍出高级感产品图的\n3个手机实用技巧', 72, 138, 936, 200, {
        fontSize: 78,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.28,
        highlightKeywords: ['3个'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      // Card 1
      makeShape('c1', '卡片1', 'roundedRect', 72, 396, 936, 270, '#FFFFFF', { zIndex: 3, borderRadius: 20, shadowColor: 'rgba(15,29,58,0.06)', shadowBlur: 24, shadowOffsetY: 8, themeSlot: 'surface' }),
      makeShape('n1', '编号1', 'numberBadge', 112, 466, 120, 120, '#1A6BFF', { zIndex: 5, badgeText: '01', themeSlot: 'primary' }),
      makeText('ct1', '技巧1标题', '关闭自动HDR，锁定主光源测光', 268, 444, 700, 66, { fontSize: 42, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('cd1', '技巧1详情', '长按画面锁定曝光并下拉小太阳，背景立刻干净通透不发灰。', 268, 522, 700, 110, { fontSize: 32, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      // Card 2
      makeShape('c2', '卡片2', 'roundedRect', 72, 704, 936, 270, '#FFFFFF', { zIndex: 3, borderRadius: 20, shadowColor: 'rgba(15,29,58,0.06)', shadowBlur: 24, shadowOffsetY: 8, themeSlot: 'surface' }),
      makeShape('n2', '编号2', 'numberBadge', 112, 774, 120, 120, '#0F2A5F', { zIndex: 5, badgeText: '02', themeSlot: 'secondary' }),
      makeText('ct2', '技巧2标题', '优先使用 2× 长焦端避免广角畸变', 268, 752, 700, 66, { fontSize: 42, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('cd2', '技巧2详情', '拍家具、门窗或包装盒时退后两步切 2×，线条横平竖直更专业。', 268, 830, 700, 110, { fontSize: 32, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      // Card 3
      makeShape('c3', '卡片3', 'roundedRect', 72, 1012, 936, 270, '#FFFFFF', { zIndex: 3, borderRadius: 20, shadowColor: 'rgba(15,29,58,0.06)', shadowBlur: 24, shadowOffsetY: 8, themeSlot: 'surface' }),
      makeShape('n3', '编号3', 'numberBadge', 112, 1082, 120, 120, '#00A8E8', { zIndex: 5, badgeText: '03', themeSlot: 'accent' }),
      makeText('ct3', '技巧3标题', '统一白平衡与品牌水印批量输出', 268, 1060, 700, 66, { fontSize: 42, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('cd3', '技巧3详情', '整组图用同一套预设调色与角落水印，主页观感立刻提升一个档次。', 268, 1138, 700, 110, { fontSize: 32, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      makeText('t3', '底部署名', '@自媒体视觉工坊 · 每天一个实操技巧', 72, 1332, 936, 54, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'authorName' }),
    ],
    ['3个技巧', '干货清单', '卡片排版', '小红书'],
  ),

  // 22. 5个方法
  buildChecklist(
    'check-02-5-methods',
    '5个方法',
    '小红书',
    '五条结构清单',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeShape('s1', '顶部深蓝块', 'rect', 0, 0, 1080, 320, '#0F1D3A', { zIndex: 2, themeSlot: 'secondary' }),
      makeText('t1', '超大数字', '5', 74, 52, 180, 220, {
        fontFamily: IMPACT_FONT,
        fontSize: 210,
        fontWeight: 900,
        color: '#38BDF8',
      }, { zIndex: 6, role: 'number', themeSlot: 'accent' }),
      makeText('t2', '主标题', '个低成本提升内容\n完播率的实用方法', 246, 86, 760, 180, {
        fontSize: 68,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.28,
      }, { zIndex: 7, role: 'mainTitle', themeSlot: 'textOnPrimary' }),
      makeShape('l1', '横线1', 'divider', 72, 514, 936, 3, '#E2E8F0', { zIndex: 3 }),
      makeShape('l2', '横线2', 'divider', 72, 710, 936, 3, '#E2E8F0', { zIndex: 3 }),
      makeShape('l3', '横线3', 'divider', 72, 906, 936, 3, '#E2E8F0', { zIndex: 3 }),
      makeShape('l4', '横线4', 'divider', 72, 1102, 936, 3, '#E2E8F0', { zIndex: 3 }),
      makeText('m1', '条目1', '01  前3秒直接抛结论，不铺垫废话', 72, 392, 936, 90, { fontSize: 42, fontWeight: 700, color: '#0F1D3A', highlightKeywords: ['01'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeText('m2', '条目2', '02  每15秒切换一次画面或重点字幕', 72, 588, 936, 90, { fontSize: 42, fontWeight: 700, color: '#0F1D3A', highlightKeywords: ['02'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeText('m3', '条目3', '03  用真实案例对比代替抽象说教', 72, 784, 936, 90, { fontSize: 42, fontWeight: 700, color: '#0F1D3A', highlightKeywords: ['03'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeText('m4', '条目4', '04  结尾留出可抄作业的行动清单', 72, 980, 936, 90, { fontSize: 42, fontWeight: 700, color: '#0F1D3A', highlightKeywords: ['04'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeText('m5', '条目5', '05  封面标题与首帧口播保持一致', 72, 1176, 936, 90, { fontSize: 42, fontWeight: 700, color: '#0F1D3A', highlightKeywords: ['05'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeText('t3', '底部标注', '干货整理 · 欢迎转发给团队成员参考', 72, 1326, 936, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['5个方法', '干货清单', '高完播', '结构化'],
  ),

  // 23. 10个知识点
  buildChecklist(
    'check-03-10-points',
    '10个知识点',
    '小红书',
    '双列密集干货',
    1080,
    1440,
    { type: 'solid', color: '#EFF5FF' },
    [
      makeText('t1', '标签', '全网最全浓缩速记卡', 72, 62, 936, 50, {
        fontSize: 30,
        fontWeight: 700,
        color: '#1A6BFF',
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '装修必看 10 个核心知识点', 60, 122, 960, 108, {
        fontSize: 72,
        fontWeight: 900,
        color: '#0F1D3A',
        align: 'center',
        highlightKeywords: ['10 个'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('box1', '左列底板', 'roundedRect', 56, 266, 466, 1040, '#FFFFFF', { zIndex: 2, borderRadius: 18, themeSlot: 'surface' }),
      makeShape('box2', '右列底板', 'roundedRect', 558, 266, 466, 1040, '#FFFFFF', { zIndex: 2, borderRadius: 18, themeSlot: 'surface' }),
      makeText('col1', '左列1-5', '01. 水电定位先定电器尺寸\n\n02. 封窗优先看壁厚与五金\n\n03. 防水涂刷至少做满两遍\n\n04. 瓷砖美缝避开潮湿天气\n\n05. 柜体板材查环保检测书', 88, 314, 404, 940, {
        fontSize: 34,
        fontWeight: 700,
        color: '#0F1D3A',
        lineHeight: 1.65,
        highlightKeywords: ['01.', '02.', '03.', '04.', '05.'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 6, role: 'body' }),
      makeText('col2', '右列6-10', '06. 灯光色温统一 3500K-4000K\n\n07. 预留扫地机上下水点位\n\n08. 门套线与踢脚线提前对色\n\n09. 阳台地漏选用防臭深水封\n\n10. 验收逐项拍照留存凭证', 590, 314, 404, 940, {
        fontSize: 34,
        fontWeight: 700,
        color: '#0F1D3A',
        lineHeight: 1.65,
        highlightKeywords: ['06.', '07.', '08.', '09.', '10.'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 6 }),
      makeText('t3', '页脚', '收藏保存 · 随时对照检查不遗漏', 56, 1344, 968, 50, {
        fontSize: 30,
        fontWeight: 600,
        color: '#475569',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['10个知识点', '双列清单', '速记卡', '收藏向'],
  ),

  // 24. 新手入门指南
  buildChecklist(
    'check-04-beginner-guide',
    '新手入门指南',
    '小红书',
    '入门手册封面',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeShape('s1', '左侧装订色带', 'rect', 0, 0, 88, 1440, '#1A6BFF', { zIndex: 2, themeSlot: 'primary' }),
      makeShape('s2', '右上年份角标', 'roundedRect', 780, 74, 224, 68, '#EFF6FF', { zIndex: 4, borderRadius: 10 }),
      makeText('t1', '年份版次', '2026 新手版', 780, 88, 224, 44, {
        fontSize: 28,
        fontWeight: 800,
        color: '#1A6BFF',
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '英文副标', 'BEGINNER HANDBOOK', 148, 174, 720, 44, {
        fontSize: 28,
        fontWeight: 700,
        color: '#64748B',
        letterSpacing: 5,
      }, { zIndex: 6 }),
      makeText('t3', '主标题', '零基础入门\n全屋定制选购\n完全指南', 148, 236, 850, 420, {
        fontSize: 102,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.24,
        highlightKeywords: ['完全指南'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s3', '目录大纲盒', 'roundedRect', 148, 706, 856, 480, '#F8FAFC', {
        zIndex: 3,
        borderRadius: 18,
        strokeColor: '#E2E8F0',
        strokeWidth: 3,
        themeSlot: 'surface',
      }),
      makeText('t4', '目录内容', 'CHAPTER 01  常见板材与环保等级怎么看\nCHAPTER 02  展开面积与投影面积算价陷阱\nCHAPTER 03  五金铰链滑轨必问清单\nCHAPTER 04  安装验收 8 项核心标准', 194, 764, 764, 370, {
        fontSize: 34,
        fontWeight: 700,
        color: '#1E293B',
        lineHeight: 2.0,
        highlightKeywords: ['CHAPTER 01', 'CHAPTER 02', 'CHAPTER 03', 'CHAPTER 04'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 6, role: 'body' }),
      makeText('t5', '作者', '出品 / 自媒体视觉工坊', 148, 1268, 856, 56, {
        fontSize: 32,
        fontWeight: 700,
        color: '#0F1D3A',
      }, { zIndex: 6, role: 'brandName' }),
    ],
    ['新手入门', '手册风', '目录感', '干货'],
  ),

  // 25. 避坑指南
  buildChecklist(
    'check-05-pitfall-guide',
    '避坑指南',
    '小红书',
    '警示避坑风',
    1080,
    1440,
    { type: 'solid', color: '#111827' },
    [
      makeShape('s1', '顶部警示条', 'rect', 0, 0, 1080, 136, '#DC2626', { zIndex: 3, themeSlot: 'primary' }),
      makeShape('s2', '警示三角图标', 'warning', 72, 34, 72, 68, '#FFFFFF', { zIndex: 5, badgeTextColor: '#DC2626' }),
      makeText('t1', '警示标语', '避坑必读 · 少走弯路省下冤枉钱', 166, 44, 840, 56, {
        fontSize: 36,
        fontWeight: 800,
        color: '#FFFFFF',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题', '签合同前一定要\n避开的 4 个大坑！', 72, 206, 936, 250, {
        fontSize: 92,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.28,
        highlightKeywords: ['4 个大坑'],
        highlightColor: '#F87171',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('c1', '坑1', 'roundedRect', 72, 510, 936, 172, '#1F2937', { zIndex: 4, borderRadius: 16, strokeColor: '#374151', strokeWidth: 2 }),
      makeText('p1', '坑1文', '坑①  只报单价不写辅料与高空安装增项', 112, 566, 856, 68, { fontSize: 38, fontWeight: 700, color: '#F8FAFC', highlightKeywords: ['坑①'], highlightColor: '#F87171' }, { zIndex: 6 }),
      makeShape('c2', '坑2', 'roundedRect', 72, 712, 936, 172, '#1F2937', { zIndex: 4, borderRadius: 16, strokeColor: '#374151', strokeWidth: 2 }),
      makeText('p2', '坑2文', '坑②  口头承诺品牌五金，合同未写具体型号', 112, 768, 856, 68, { fontSize: 38, fontWeight: 700, color: '#F8FAFC', highlightKeywords: ['坑②'], highlightColor: '#F87171' }, { zIndex: 6 }),
      makeShape('c3', '坑3', 'roundedRect', 72, 914, 936, 172, '#1F2937', { zIndex: 4, borderRadius: 16, strokeColor: '#374151', strokeWidth: 2 }),
      makeText('p3', '坑3文', '坑③  玻璃未标注 3C 认证钢化标识与中空规格', 112, 970, 856, 68, { fontSize: 38, fontWeight: 700, color: '#F8FAFC', highlightKeywords: ['坑③'], highlightColor: '#F87171' }, { zIndex: 6 }),
      makeShape('c4', '坑4', 'roundedRect', 72, 1116, 936, 172, '#1F2937', { zIndex: 4, borderRadius: 16, strokeColor: '#374151', strokeWidth: 2 }),
      makeText('p4', '坑4文', '坑④  售后质保年限模糊，未区分型材与易损件', 112, 1172, 856, 68, { fontSize: 38, fontWeight: 700, color: '#F8FAFC', highlightKeywords: ['坑④'], highlightColor: '#F87171' }, { zIndex: 6 }),
      makeText('t3', '底部提示', '建议截图保存 · 签约前逐条核对', 72, 1336, 936, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#9CA3AF',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['避坑指南', '警示风', '装修签约', '高收藏'],
  ),

  // 26. 工具推荐
  buildChecklist(
    'check-06-tools-recommend',
    '工具推荐',
    '小红书',
    '效率工具矩阵',
    1080,
    1440,
    { type: 'solid', color: '#F5F7FA' },
    [
      makeText('t1', '标签', '效率工具箱 · 亲测好用', 72, 74, 520, 52, {
        fontSize: 32,
        fontWeight: 700,
        color: '#1A6BFF',
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '自媒体博主私藏的\n4款免费生产力工具', 72, 136, 936, 200, {
        fontSize: 78,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.28,
        highlightKeywords: ['4款免费'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      // 2x2 Tool Grid
      makeShape('g1', '工具卡1', 'roundedRect', 72, 392, 448, 420, '#FFFFFF', { zIndex: 3, borderRadius: 20, strokeColor: '#E2E8F0', strokeWidth: 2, themeSlot: 'surface' }),
      makeShape('g1b', '图标1', 'roundedRect', 108, 434, 92, 92, '#1A6BFF', { zIndex: 5, borderRadius: 18, themeSlot: 'primary' }),
      makeText('g1i', '字1', '封', 108, 452, 92, 60, { fontSize: 44, fontWeight: 900, color: '#FFFFFF', align: 'center' }, { zIndex: 6 }),
      makeText('g1t', '标题1', '封面排版工坊', 108, 554, 376, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('g1d', '描述1', '50套可编辑模板，改字换图直接出高清封面', 108, 622, 376, 150, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      makeShape('g2', '工具卡2', 'roundedRect', 560, 392, 448, 420, '#FFFFFF', { zIndex: 3, borderRadius: 20, strokeColor: '#E2E8F0', strokeWidth: 2, themeSlot: 'surface' }),
      makeShape('g2b', '图标2', 'roundedRect', 596, 434, 92, 92, '#0F2A5F', { zIndex: 5, borderRadius: 18, themeSlot: 'secondary' }),
      makeText('g2i', '字2', '批', 596, 452, 92, 60, { fontSize: 44, fontWeight: 900, color: '#FFFFFF', align: 'center' }, { zIndex: 6 }),
      makeText('g2t', '标题2', '批量水印调色', 596, 554, 376, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('g2d', '描述2', '百张产品图本地一键加品牌Logo与统一色感', 596, 622, 376, 150, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      makeShape('g3', '工具卡3', 'roundedRect', 72, 852, 448, 420, '#FFFFFF', { zIndex: 3, borderRadius: 20, strokeColor: '#E2E8F0', strokeWidth: 2, themeSlot: 'surface' }),
      makeShape('g3b', '图标3', 'roundedRect', 108, 894, 92, 92, '#059669', { zIndex: 5, borderRadius: 18 }),
      makeText('g3i', '字3', '长', 108, 912, 92, 60, { fontSize: 44, fontWeight: 900, color: '#FFFFFF', align: 'center' }, { zIndex: 6 }),
      makeText('g3t', '标题3', '详情长图拼接', 108, 1014, 376, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('g3d', '描述3', '内置卖点/参数/工艺模块，快速出产品宣传长图', 108, 1082, 376, 150, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      makeShape('g4', '工具卡4', 'roundedRect', 560, 852, 448, 420, '#FFFFFF', { zIndex: 3, borderRadius: 20, strokeColor: '#E2E8F0', strokeWidth: 2, themeSlot: 'surface' }),
      makeShape('g4b', '图标4', 'roundedRect', 596, 894, 92, 92, '#00A8E8', { zIndex: 5, borderRadius: 18, themeSlot: 'accent' }),
      makeText('g4i', '字4', '压', 596, 912, 92, 60, { fontSize: 44, fontWeight: 900, color: '#FFFFFF', align: 'center' }, { zIndex: 6 }),
      makeText('g4t', '标题4', '指定体积压缩', 596, 1014, 376, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('g4d', '描述4', '精准控图 200KB / 500KB，保护隐私不上传云端', 596, 1082, 376, 150, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.55 }, { zIndex: 6 }),

      makeText('t3', '脚注', '全部支持离线 PWA 使用 · 电脑手机通用', 72, 1326, 936, 50, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['工具推荐', '2x2宫格', '效率神器', '干货'],
  ),

  // 27. 学习路线
  buildChecklist(
    'check-07-learning-roadmap',
    '学习路线',
    '小红书',
    '时间轴进阶路线',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeText('t1', '标签', 'ROADMAP · 阶段成长地图', 76, 70, 620, 48, {
        fontSize: 30,
        fontWeight: 700,
        color: '#1A6BFF',
        letterSpacing: 2,
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '30天从0到1做通\n垂直账号学习路线', 76, 134, 928, 200, {
        fontSize: 78,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.26,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('line', '垂直时间轴线', 'rect', 124, 410, 8, 860, '#BFDBFE', { zIndex: 2 }),

      makeShape('d1', '节点1', 'numberBadge', 88, 400, 80, 80, '#1A6BFF', { zIndex: 5, badgeText: 'W1', themeSlot: 'primary' }),
      makeText('s1t', '阶段1标题', '第1周 · 账号定位与对标拆解', 206, 404, 790, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('s1d', '阶段1内容', '明确变现产品、收集20个同行高互动选题与封面版式', 206, 470, 790, 86, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.5 }, { zIndex: 6 }),

      makeShape('d2', '节点2', 'numberBadge', 88, 636, 80, 80, '#1A6BFF', { zIndex: 5, badgeText: 'W2', themeSlot: 'primary' }),
      makeText('s2t', '阶段2标题', '第2周 · 建立视觉模板与内容库', 206, 640, 790, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('s2d', '阶段2内容', '固定品牌配色、字体与3套主力封面模板，稳定日更节奏', 206, 706, 790, 86, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.5 }, { zIndex: 6 }),

      makeShape('d3', '节点3', 'numberBadge', 88, 872, 80, 80, '#0F2A5F', { zIndex: 5, badgeText: 'W3', themeSlot: 'secondary' }),
      makeText('s3t', '阶段3标题', '第3周 · 复盘数据优化开头与标题', 206, 876, 790, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('s3d', '阶段3内容', '淘汰低点击表达，复制高收藏结构，打磨评论区互动钩子', 206, 942, 790, 86, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.5 }, { zIndex: 6 }),

      makeShape('d4', '节点4', 'numberBadge', 88, 1108, 80, 80, '#00A8E8', { zIndex: 5, badgeText: 'W4', themeSlot: 'accent' }),
      makeText('s4t', '阶段4标题', '第4周 · 搭建引流与产品转化闭环', 206, 1112, 790, 56, { fontSize: 40, fontWeight: 800, color: '#0F1D3A' }, { zIndex: 6 }),
      makeText('s4d', '阶段4内容', '完善置顶笔记、详情长图与咨询话术，跑通持续获客流程', 206, 1178, 790, 86, { fontSize: 30, fontWeight: 500, color: '#475569', lineHeight: 1.5 }, { zIndex: 6 }),

      makeText('t3', '底部署名', '按周执行 · 完整可落地路线图', 76, 1330, 928, 50, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['学习路线', '时间轴', '成长地图', '系统干货'],
  ),

  // 28. 操作步骤
  buildChecklist(
    'check-08-steps-flow',
    '操作步骤',
    '小红书',
    'SOP流程步骤图',
    1080,
    1440,
    { type: 'solid', color: '#F4F8FF' },
    [
      makeShape('s1', '顶部胶囊', 'roundedRect', 320, 74, 440, 68, '#1A6BFF', { zIndex: 4, borderRadius: 34, themeSlot: 'primary' }),
      makeText('t1', '标签', '保姆级操作 SOP', 320, 88, 440, 44, {
        fontSize: 32,
        fontWeight: 800,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题', '4步搞定一组电商\n爆款产品宣传图', 72, 174, 936, 196, {
        fontSize: 76,
        fontWeight: 900,
        color: '#0F1D3A',
        align: 'center',
        lineHeight: 1.28,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      makeShape('b1', '步骤1', 'roundedRect', 96, 414, 888, 176, '#FFFFFF', { zIndex: 3, borderRadius: 16, strokeColor: '#BFDBFE', strokeWidth: 3, themeSlot: 'surface' }),
      makeText('st1', '步1', 'STEP 1   批量导入实拍原图并统一调色', 142, 470, 796, 66, { fontSize: 38, fontWeight: 800, color: '#0F1D3A', highlightKeywords: ['STEP 1'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeShape('a1', '箭头1', 'triangle', 518, 600, 44, 28, '#1A6BFF', { zIndex: 5, rotation: 180, themeSlot: 'primary' }),

      makeShape('b2', '步骤2', 'roundedRect', 96, 638, 888, 176, '#FFFFFF', { zIndex: 3, borderRadius: 16, strokeColor: '#BFDBFE', strokeWidth: 3, themeSlot: 'surface' }),
      makeText('st2', '步2', 'STEP 2   一键应用品牌 Logo 与联系方式水印', 142, 694, 796, 66, { fontSize: 38, fontWeight: 800, color: '#0F1D3A', highlightKeywords: ['STEP 2'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeShape('a2', '箭头2', 'triangle', 518, 824, 44, 28, '#1A6BFF', { zIndex: 5, rotation: 180, themeSlot: 'primary' }),

      makeShape('b3', '步骤3', 'roundedRect', 96, 862, 888, 176, '#FFFFFF', { zIndex: 3, borderRadius: 16, strokeColor: '#BFDBFE', strokeWidth: 3, themeSlot: 'surface' }),
      makeText('st3', '步3', 'STEP 3   套用封面模板与详情长图生成主图', 142, 918, 796, 66, { fontSize: 38, fontWeight: 800, color: '#0F1D3A', highlightKeywords: ['STEP 3'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
      makeShape('a3', '箭头3', 'triangle', 518, 1048, 44, 28, '#1A6BFF', { zIndex: 5, rotation: 180, themeSlot: 'primary' }),

      makeShape('b4', '步骤4', 'roundedRect', 96, 1086, 888, 176, '#1A6BFF', { zIndex: 3, borderRadius: 16, themeSlot: 'primary' }),
      makeText('st4', '步4', 'STEP 4   按目标体积压缩并打包 ZIP 分发', 142, 1142, 796, 66, { fontSize: 38, fontWeight: 800, color: '#FFFFFF' }, { zIndex: 6, themeSlot: 'textOnPrimary' }),

      makeText('t3', '底部说明', '全程在浏览器本地完成 · 10分钟产出整套素材', 72, 1322, 936, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#475569',
        align: 'center',
      }, { zIndex: 6, role: 'subtitle' }),
    ],
    ['操作步骤', '流程图', 'SOP', '保姆级'],
  ),

  // 29. 经验总结
  buildChecklist(
    'check-09-experience-summary',
    '经验总结',
    '小红书',
    '复盘笔记本风',
    1080,
    1440,
    { type: 'solid', color: '#F8F9FB' },
    [
      makeShape('s1', '笔记本纸张卡', 'roundedRect', 56, 56, 968, 1328, '#FFFFFF', {
        zIndex: 2,
        borderRadius: 20,
        strokeColor: '#CBD5E1',
        strokeWidth: 3,
        themeSlot: 'surface',
      }),
      makeShape('s2', '顶部装订孔1', 'circle', 160, 96, 28, 28, '#E2E8F0', { zIndex: 4 }),
      makeShape('s3', '顶部装订孔2', 'circle', 340, 96, 28, 28, '#E2E8F0', { zIndex: 4 }),
      makeShape('s4', '顶部装订孔3', 'circle', 526, 96, 28, 28, '#E2E8F0', { zIndex: 4 }),
      makeShape('s5', '顶部装订孔4', 'circle', 712, 96, 28, 28, '#E2E8F0', { zIndex: 4 }),
      makeShape('s6', '顶部装订孔5', 'circle', 892, 96, 28, 28, '#E2E8F0', { zIndex: 4 }),
      makeText('t1', '主标题', '深耕行业5年总结：\n做好口碑生意的\n6条底层经验', 112, 186, 856, 300, {
        fontSize: 78,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.28,
        highlightKeywords: ['6条底层经验'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 7, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s7', '分割双线', 'rect', 112, 514, 856, 6, '#1A6BFF', { zIndex: 5, themeSlot: 'primary' }),
      makeText('t2', '经验正文', '✓  把参数讲透，客户自然减少比价犹豫\n✓  用真实工地与成品图，胜过十句口号\n✓  建立固定交付清单，让每一步都可追溯\n✓  每张外发图带上品牌识别，持续沉淀信任\n✓  把高频问题做成图文合集，节省80%沟通\n✓  售后响应速度，就是最好的二次转介绍', 112, 566, 856, 660, {
        fontSize: 38,
        fontWeight: 600,
        color: '#1E293B',
        lineHeight: 1.95,
        highlightKeywords: ['✓'],
        highlightColor: '#1A6BFF',
      }, { zIndex: 7, role: 'body' }),
      makeText('t3', '署名日期', '复盘笔记 · 作者：自媒体视觉工坊', 112, 1272, 856, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#64748B',
        align: 'right',
      }, { zIndex: 6, role: 'authorName' }),
    ],
    ['经验总结', '复盘笔记', '笔记本风', '深度干货'],
  ),

  // 30. 知识速查表
  buildChecklist(
    'check-10-cheatsheet',
    '知识速查表',
    '小红书',
    '表格速查卡',
    1080,
    1440,
    { type: 'solid', color: '#0F1D3A' },
    [
      makeText('t1', '标签', 'CHEAT SHEET · 一表速查', 72, 68, 600, 48, {
        fontFamily: MONO_FONT,
        fontSize: 30,
        fontWeight: 700,
        color: '#38BDF8',
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '主流自媒体平台\n封面尺寸速查表', 72, 130, 936, 196, {
        fontSize: 78,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.25,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      // Table Header
      makeShape('th', '表头', 'roundedRect', 64, 370, 952, 92, '#1A6BFF', { zIndex: 4, borderRadius: 12, themeSlot: 'primary' }),
      makeText('th1', '表头文字', '平台名称             推荐比例             常用像素尺寸', 102, 396, 876, 46, {
        fontSize: 32,
        fontWeight: 800,
        color: '#FFFFFF',
      }, { zIndex: 6, themeSlot: 'textOnPrimary' }),

      // Table Rows
      makeShape('r1', '行1', 'roundedRect', 64, 482, 952, 118, '#162544', { zIndex: 3, borderRadius: 10 }),
      makeText('rt1', '行1文', '小红书竖版              3 : 4                 1080 × 1440', 102, 518, 876, 52, { fontSize: 34, fontWeight: 700, color: '#F8FAFC' }, { zIndex: 6 }),

      makeShape('r2', '行2', 'roundedRect', 64, 616, 952, 118, '#1E293B', { zIndex: 3, borderRadius: 10 }),
      makeText('rt2', '行2文', '抖音 / 快手              9 : 16               1080 × 1920', 102, 652, 876, 52, { fontSize: 34, fontWeight: 700, color: '#F8FAFC' }, { zIndex: 6 }),

      makeShape('r3', '行3', 'roundedRect', 64, 750, 952, 118, '#162544', { zIndex: 3, borderRadius: 10 }),
      makeText('rt3', '行3文', '公众号头条             2.35 : 1                900 × 383', 102, 786, 876, 52, { fontSize: 34, fontWeight: 700, color: '#F8FAFC' }, { zIndex: 6 }),

      makeShape('r4', '行4', 'roundedRect', 64, 884, 952, 118, '#1E293B', { zIndex: 3, borderRadius: 10 }),
      makeText('rt4', '行4文', 'B站 / YouTube         16 : 9                1920 × 1080', 102, 920, 876, 52, { fontSize: 34, fontWeight: 700, color: '#F8FAFC' }, { zIndex: 6 }),

      makeShape('r5', '行5', 'roundedRect', 64, 1018, 952, 118, '#162544', { zIndex: 3, borderRadius: 10 }),
      makeText('rt5', '行5文', '电商主图 / 朋友圈       1 : 1                 1080 × 1080', 102, 1054, 876, 52, { fontSize: 34, fontWeight: 700, color: '#F8FAFC' }, { zIndex: 6 }),

      makeText('t3', '底部提示', '建议收藏备用 · 以上为常用推荐预设，支持随时自定义', 64, 1226, 952, 100, {
        fontSize: 30,
        fontWeight: 500,
        color: '#94A3B8',
        align: 'center',
        lineHeight: 1.6,
      }, { zIndex: 6, role: 'subtitle', themeSlot: 'textSecondary' }),
    ],
    ['速查表', '表格排版', '参数大全', '高收藏'],
  ),
];
