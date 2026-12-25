import type { CoverTemplate } from '../../types/editor';
import {
  IMPACT_FONT,
  SERIF_FONT,
  inferEditableFields,
  makeImage,
  makeShape,
  makeText,
} from '../factory';

function buildProduct(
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
    category: 'product',
    categoryLabel: '产品营销风格',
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

export const PRODUCT_TEMPLATES: CoverTemplate[] = [
  // 31. 产品主视觉
  buildProduct(
    'prod-01-hero-visual',
    '产品主视觉',
    '淘宝',
    '高端产品主图',
    1080,
    1440,
    { type: 'solid', color: '#F4F7FB' },
    [
      makeShape('s1', '顶部品牌栏', 'rect', 0, 0, 1080, 130, '#FFFFFF', { zIndex: 2, themeSlot: 'surface' }),
      makeText('t1', '品牌名称', 'CREATOR HOME · 旗舰系列', 64, 42, 620, 50, {
        fontSize: 32,
        fontWeight: 800,
        color: '#0F1D3A',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'brandName', themeSlot: 'textPrimary' }),
      makeText('t2', '右上角标', '2026 旗舰新品', 740, 38, 276, 56, {
        fontSize: 28,
        fontWeight: 700,
        color: '#FFFFFF',
        backgroundColor: '#1A6BFF',
        backgroundRadius: 8,
        align: 'center',
      }, { zIndex: 6, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t3', '主标题', '极窄全景系统推拉门', 64, 178, 952, 108, {
        fontSize: 80,
        fontWeight: 900,
        color: '#0F1D3A',
        align: 'center',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t4', '副标题', '16mm极窄可视面 · 静音磁悬浮滑轨 · 42dB深睡隔音', 64, 294, 952, 60, {
        fontSize: 34,
        fontWeight: 500,
        color: '#475569',
        align: 'center',
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeImage('i1', '产品主视觉图', 64, 390, 952, 820, {
        borderRadius: 20,
        shadowColor: 'rgba(15, 29, 58, 0.12)',
        shadowBlur: 36,
        shadowOffsetY: 16,
        placeholderLabel: '上传高清产品主图',
        placeholderBg: '#DCE8F8',
        zIndex: 5,
        role: 'productImage',
      }),
      makeShape('s2', '底部利益条', 'roundedRect', 64, 1252, 952, 126, '#0F1D3A', { zIndex: 6, borderRadius: 16, themeSlot: 'secondary' }),
      makeText('t5', '底部价格与卖点', '工厂直供价 ¥1,280/㎡ 起   |   免费上门量尺出图', 96, 1290, 888, 56, {
        fontSize: 36,
        fontWeight: 800,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 8, role: 'price', themeSlot: 'textOnPrimary' }),
    ],
    ['产品主图', '门窗家具', '高端极简', '电商'],
  ),

  // 32. 产品卖点展示
  buildProduct(
    'prod-02-selling-points',
    '产品卖点展示',
    '淘宝',
    '核心卖点拆解',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeImage('i1', '顶部横幅主图', 0, 0, 1080, 680, {
        placeholderLabel: '上传产品特写大图',
        placeholderBg: '#E6F0FF',
        zIndex: 2,
        role: 'productImage',
      }),
      makeShape('s1', '悬浮蓝标', 'roundedRect', 64, 54, 260, 66, '#1A6BFF', { zIndex: 6, borderRadius: 8, themeSlot: 'primary' }),
      makeText('t1', '标签', '核心四大卖点', 64, 68, 260, 44, {
        fontSize: 30,
        fontWeight: 800,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 7, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeText('t2', '主标题', '为什么这款产品\n成为客户首选？', 64, 728, 952, 180, {
        fontSize: 70,
        fontWeight: 900,
        color: '#0F1D3A',
        lineHeight: 1.24,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      // 4 selling point pills
      makeShape('p1', '卖点卡1', 'roundedRect', 64, 944, 460, 188, '#F4F8FF', { zIndex: 4, borderRadius: 16, themeSlot: 'surface' }),
      makeText('pt1', '卖点1', '01. 航空级原铝\n2.0mm加厚壁厚更抗风', 96, 984, 396, 120, { fontSize: 32, fontWeight: 700, color: '#0F1D3A', lineHeight: 1.55, highlightKeywords: ['01.'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),

      makeShape('p2', '卖点卡2', 'roundedRect', 556, 944, 460, 188, '#F4F8FF', { zIndex: 4, borderRadius: 16, themeSlot: 'surface' }),
      makeText('pt2', '卖点2', '02. 3C钢化中空\n充氩气双层隔音隔热', 588, 984, 396, 120, { fontSize: 32, fontWeight: 700, color: '#0F1D3A', lineHeight: 1.55, highlightKeywords: ['02.'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),

      makeShape('p3', '卖点卡3', 'roundedRect', 64, 1164, 460, 188, '#F4F8FF', { zIndex: 4, borderRadius: 16, themeSlot: 'surface' }),
      makeText('pt3', '卖点3', '03. 隐藏式排水\n暴雨不倒灌不积水', 96, 1204, 396, 120, { fontSize: 32, fontWeight: 700, color: '#0F1D3A', lineHeight: 1.55, highlightKeywords: ['03.'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),

      makeShape('p4', '卖点卡4', 'roundedRect', 556, 1164, 460, 188, '#F4F8FF', { zIndex: 4, borderRadius: 16, themeSlot: 'surface' }),
      makeText('pt4', '卖点4', '04. 10年安心质保\n厂家直派专业安装队', 588, 1204, 396, 120, { fontSize: 32, fontWeight: 700, color: '#0F1D3A', lineHeight: 1.55, highlightKeywords: ['04.'], highlightColor: '#1A6BFF' }, { zIndex: 6 }),
    ],
    ['产品卖点', '四宫格卖点', '电商详情', '门窗'],
  ),

  // 33. 产品参数展示
  buildProduct(
    'prod-03-specs-sheet',
    '产品参数展示',
    '淘宝',
    '工业级参数表',
    1080,
    1440,
    { type: 'solid', color: '#0B162C' },
    [
      makeText('t1', '英文标眉', 'SPECIFICATIONS / 硬核参数一览', 72, 68, 720, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#60A5FA',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '118系列 断桥系统窗', 72, 126, 936, 102, {
        fontSize: 74,
        fontWeight: 900,
        color: '#FFFFFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeImage('i1', '结构剖面图', 72, 260, 936, 460, {
        borderRadius: 16,
        borderColor: '#1E3A8A',
        borderWidth: 3,
        placeholderLabel: '上传产品结构/截面实拍图',
        placeholderBg: '#162544',
        zIndex: 4,
        role: 'productImage',
      }),
      makeShape('s1', '参数面板', 'roundedRect', 72, 760, 936, 520, '#13223D', { zIndex: 3, borderRadius: 18, strokeColor: '#2563EB', strokeWidth: 2 }),
      makeText('t3', '参数明细', '型材系列：118mm 框扇齐平系统\n型材壁厚：2.0mm 6063-T5 原生铝\n隔热条宽：35.3mm PA66-GF25 尼龙条\n玻璃配置：5+20A+5 双钢化中空（可选三玻）\n五金系统：进口定制承重铰链 / 多点锁闭\n密封工艺：三道汽车级 EPDM 等压胶条', 112, 804, 856, 440, {
        fontSize: 34,
        fontWeight: 600,
        color: '#F1F5F9',
        lineHeight: 1.85,
        highlightKeywords: ['2.0mm', '35.3mm', '5+20A+5', 'EPDM'],
        highlightColor: '#38BDF8',
      }, { zIndex: 6, role: 'body' }),
      makeText('t4', '底部标注', '支持全屋尺寸定制 · 提供检测报告', 72, 1326, 936, 52, {
        fontSize: 30,
        fontWeight: 600,
        color: '#94A3B8',
        align: 'center',
      }, { zIndex: 6, role: 'brandName' }),
    ],
    ['产品参数', '工业蓝', '建材门窗', '机械设备'],
  ),

  // 34. 产品场景展示
  buildProduct(
    'prod-04-lifestyle-scene',
    '产品场景展示',
    '小红书',
    '实景氛围大片',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeImage('i1', '全幅场景大片', 0, 0, 1080, 1020, {
        placeholderLabel: '上传客厅/阳台/卧室实景应用大片',
        placeholderBg: '#DCE6F2',
        zIndex: 2,
        role: 'productImage',
      }),
      makeShape('s1', '底部重叠白卡', 'roundedRect', 56, 910, 968, 474, '#FFFFFF', {
        zIndex: 5,
        borderRadius: 24,
        shadowColor: 'rgba(15, 29, 58, 0.14)',
        shadowBlur: 40,
        shadowOffsetY: 12,
        themeSlot: 'surface',
      }),
      makeText('t1', '场景标签', '实景落地案例 · 142㎡现代极简宅', 108, 964, 864, 52, {
        fontSize: 30,
        fontWeight: 700,
        color: '#1A6BFF',
      }, { zIndex: 7, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '把自然光引入室内每一寸角落', 108, 1030, 864, 150, {
        fontFamily: SERIF_FONT,
        fontSize: 64,
        fontWeight: 800,
        color: '#0F1D3A',
        lineHeight: 1.28,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t3', '副标题', '定制色号：曜石灰  ·  工期：15天交付  ·  可预约同款方案', 108, 1212, 864, 62, {
        fontSize: 32,
        fontWeight: 500,
        color: '#64748B',
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeShape('s2', '底部细线', 'rect', 108, 1296, 864, 2, '#E2E8F0', { zIndex: 6 }),
      makeText('t4', '品牌名', '品牌案例库 · 自媒体视觉工坊', 108, 1316, 864, 46, {
        fontSize: 28,
        fontWeight: 700,
        color: '#0F1D3A',
      }, { zIndex: 7, role: 'brandName' }),
    ],
    ['场景展示', '家居案例', '氛围大片', '全屋定制'],
  ),

  // 35. 产品价格展示 (1:1 电商主图)
  buildProduct(
    'prod-05-price-promo',
    '产品价格展示',
    '拼多多',
    '限时特惠主图',
    1080,
    1080,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeImage('i1', '产品实拍主图', 44, 44, 992, 670, {
        borderRadius: 18,
        placeholderLabel: '上传产品高清主图',
        placeholderBg: '#EDF4FF',
        zIndex: 2,
        role: 'productImage',
      }),
      makeShape('s1', '左上利益角标', 'tag', 44, 72, 310, 76, '#1A6BFF', { zIndex: 6, themeSlot: 'primary' }),
      makeText('t1', '标签', '厂家直供特惠', 84, 90, 250, 44, {
        fontSize: 30,
        fontWeight: 800,
        color: '#FFFFFF',
      }, { zIndex: 7, role: 'tag', themeSlot: 'textOnPrimary' }),
      makeShape('s2', '底部价格横幅', 'roundedRect', 44, 742, 992, 294, '#0F1D3A', { zIndex: 4, borderRadius: 18, themeSlot: 'secondary' }),
      makeShape('s3', '右侧蓝价牌', 'roundedRect', 640, 774, 360, 230, '#1A6BFF', { zIndex: 5, borderRadius: 14, themeSlot: 'primary' }),
      makeText('t2', '主标题', '明星爆款全屋套餐', 80, 782, 530, 80, {
        fontSize: 54,
        fontWeight: 900,
        color: '#FFFFFF',
      }, { zIndex: 7, role: 'mainTitle', themeSlot: 'textOnPrimary' }),
      makeText('t3', '副标题', '含测量 + 设计 + 配送 + 专业安装\n下单即享10年质保服务', 80, 876, 530, 120, {
        fontSize: 30,
        fontWeight: 500,
        color: '#CBD5E1',
        lineHeight: 1.6,
      }, { zIndex: 7, role: 'subtitle' }),
      makeText('t4', '价签头', '活动到手价', 640, 798, 360, 46, {
        fontSize: 28,
        fontWeight: 700,
        color: '#DBEAFE',
        align: 'center',
      }, { zIndex: 7 }),
      makeText('t5', '主价格', '¥699', 640, 850, 360, 118, {
        fontFamily: IMPACT_FONT,
        fontSize: 96,
        fontWeight: 900,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 7, role: 'price', themeSlot: 'textOnPrimary' }),
    ],
    ['价格展示', '电商主图', '1:1', '活动促销'],
  ),

  // 36. 新品发布
  buildProduct(
    'prod-06-new-launch',
    '新品发布',
    '小红书',
    '发布会科技感',
    1080,
    1440,
    { type: 'solid', color: '#090E1A' },
    [
      makeShape('s1', '背景光圈轮廓', 'circle', 160, 360, 760, 760, '#122244', {
        zIndex: 1,
        strokeColor: '#1A6BFF',
        strokeWidth: 4,
      }),
      makeText('t1', '发布日期标', 'NEW ARRIVAL  ·  2026 SPRING', 72, 86, 936, 48, {
        fontSize: 28,
        fontWeight: 700,
        color: '#60A5FA',
        align: 'center',
        letterSpacing: 6,
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', 'PRO SERIES 新品首发', 72, 154, 936, 120, {
        fontSize: 82,
        fontWeight: 900,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t3', '副标题', '更轻、更静、更坚固的新一代工艺美学', 72, 282, 936, 56, {
        fontSize: 34,
        fontWeight: 500,
        color: '#94A3B8',
        align: 'center',
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeImage('i1', '新品居中主图', 150, 404, 780, 720, {
        borderRadius: 28,
        borderColor: '#3B82F6',
        borderWidth: 3,
        placeholderLabel: '上传新品高清透视 / 棚拍图',
        placeholderBg: '#162544',
        zIndex: 5,
        role: 'productImage',
      }),
      makeShape('s2', '底部预约胶囊', 'roundedRect', 240, 1214, 600, 100, '#1A6BFF', { zIndex: 6, borderRadius: 50, themeSlot: 'primary' }),
      makeText('t4', '行动号召', '现已开放首批体验预约 →', 240, 1240, 600, 52, {
        fontSize: 36,
        fontWeight: 800,
        color: '#FFFFFF',
        align: 'center',
      }, { zIndex: 8, role: 'brandName', themeSlot: 'textOnPrimary' }),
    ],
    ['新品发布', '科技感', '深色高级', '发布会'],
  ),

  // 37. 工厂实力展示
  buildProduct(
    'prod-07-factory-power',
    '工厂实力展示',
    '抖音',
    '源头工厂背书',
    1080,
    1440,
    { type: 'solid', color: '#F5F7FA' },
    [
      makeShape('s1', '顶部深蓝头部', 'rect', 0, 0, 1080, 340, '#0F2A5F', { zIndex: 2, themeSlot: 'secondary' }),
      makeShape('s2', '盾牌认证标', 'iconShield', 72, 66, 68, 72, '#38BDF8', { zIndex: 6, themeSlot: 'accent' }),
      makeText('t1', '认证标签', '实体源头工厂 · 欢迎实地考察验厂', 160, 80, 840, 50, {
        fontSize: 32,
        fontWeight: 700,
        color: '#93C5FD',
      }, { zIndex: 6, role: 'tag', themeSlot: 'accent' }),
      makeText('t2', '主标题', '20,000㎡ 智能制造基地', 72, 168, 936, 120, {
        fontSize: 76,
        fontWeight: 900,
        color: '#FFFFFF',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textOnPrimary' }),

      makeImage('i1', '车间大图', 64, 384, 952, 490, {
        borderRadius: 16,
        placeholderLabel: '上传工厂生产车间 / 自动化产线实景图',
        placeholderBg: '#DCE6F5',
        zIndex: 4,
        role: 'productImage',
      }),
      makeImage('i2', '左小图', 64, 902, 462, 260, {
        borderRadius: 14,
        placeholderLabel: 'CNC精加工设备实拍',
        placeholderBg: '#E2E8F0',
        zIndex: 4,
      }),
      makeImage('i3', '右小图', 554, 902, 462, 260, {
        borderRadius: 14,
        placeholderLabel: '成品品控质检仓储区',
        placeholderBg: '#E2E8F0',
        zIndex: 4,
      }),

      // 3 Trust Metrics
      makeShape('m1', '数据条背景', 'roundedRect', 64, 1196, 952, 180, '#FFFFFF', { zIndex: 4, borderRadius: 16, strokeColor: '#CBD5E1', strokeWidth: 2, themeSlot: 'surface' }),
      makeText('mt1', '实力数据1', '15年+\n制造经验', 88, 1230, 280, 120, { fontSize: 38, fontWeight: 900, color: '#1A6BFF', align: 'center', lineHeight: 1.35 }, { zIndex: 6, themeSlot: 'primary' }),
      makeText('mt2', '实力数据2', '100%\n出厂全检', 400, 1230, 280, 120, { fontSize: 38, fontWeight: 900, color: '#0F1D3A', align: 'center', lineHeight: 1.35 }, { zIndex: 6 }),
      makeText('mt3', '实力数据3', '7-15天\n标准交付', 712, 1230, 280, 120, { fontSize: 38, fontWeight: 900, color: '#0F1D3A', align: 'center', lineHeight: 1.35 }, { zIndex: 6 }),
    ],
    ['工厂实力', 'B2B制造', '门窗建材', '验厂背书'],
  ),

  // 38. 品牌宣传
  buildProduct(
    'prod-08-brand-campaign',
    '品牌宣传',
    '微信公众号',
    '品牌横版头图',
    900,
    383,
    { type: 'solid', color: '#0F1D3A' },
    [
      makeShape('s1', '左侧蓝条', 'rect', 0, 0, 16, 383, '#1A6BFF', { zIndex: 3, themeSlot: 'primary' }),
      makeText('t1', '品牌标识', 'CREATOR STUDIO BRAND', 48, 42, 460, 34, {
        fontSize: 20,
        fontWeight: 700,
        color: '#60A5FA',
        letterSpacing: 3,
      }, { zIndex: 6, role: 'brandName', themeSlot: 'accent' }),
      makeText('t2', '主标题', '以工程级标准\n重塑品质人居空间', 48, 94, 490, 150, {
        fontSize: 48,
        fontWeight: 900,
        color: '#FFFFFF',
        lineHeight: 1.28,
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeText('t3', '副标题', '专注系统门窗与高端全屋定制 · 全国300+服务网点', 48, 282, 490, 64, {
        fontSize: 22,
        fontWeight: 500,
        color: '#CBD5E1',
        lineHeight: 1.45,
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textSecondary' }),
      makeImage('i1', '右侧品牌大图', 566, 32, 302, 319, {
        borderRadius: 14,
        borderColor: '#3B82F6',
        borderWidth: 2,
        placeholderLabel: '品牌主视觉 / 展厅图',
        placeholderBg: '#1E3A5F',
        zIndex: 5,
        role: 'productImage',
      }),
    ],
    ['公众号头条', '品牌宣传', '2.35:1', '横版'],
  ),

  // 39. 产品细节展示
  buildProduct(
    'prod-09-detail-zoom',
    '产品细节展示',
    '小红书',
    '微距工艺放大',
    1080,
    1440,
    { type: 'solid', color: '#FFFFFF' },
    [
      makeText('t1', '标签', 'DETAIL FOCUS · 工艺放大镜', 72, 68, 600, 48, {
        fontSize: 30,
        fontWeight: 700,
        color: '#1A6BFF',
        letterSpacing: 2,
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '经得起放大的 3 处做工细节', 72, 128, 936, 100, {
        fontSize: 66,
        fontWeight: 900,
        color: '#0F1D3A',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),

      makeImage('i1', '主产品图', 72, 260, 936, 560, {
        borderRadius: 18,
        placeholderLabel: '上传产品整体实拍图',
        placeholderBg: '#EFF5FF',
        zIndex: 4,
        role: 'productImage',
      }),
      makeShape('hc', '重点放大圆圈', 'handCircle', 620, 430, 180, 180, '#1A6BFF', { zIndex: 7, strokeWidth: 8, themeSlot: 'primary' }),

      makeImage('d1', '细节圆图1', 72, 872, 286, 286, { cropShape: 'circle', borderColor: '#1A6BFF', borderWidth: 4, placeholderLabel: '细节特写 01', placeholderBg: '#E6F0FF', zIndex: 5 }),
      makeImage('d2', '细节圆图2', 397, 872, 286, 286, { cropShape: 'circle', borderColor: '#1A6BFF', borderWidth: 4, placeholderLabel: '细节特写 02', placeholderBg: '#E6F0FF', zIndex: 5 }),
      makeImage('d3', '细节圆图3', 722, 872, 286, 286, { cropShape: 'circle', borderColor: '#1A6BFF', borderWidth: 4, placeholderLabel: '细节特写 03', placeholderBg: '#E6F0FF', zIndex: 5 }),

      makeText('dt1', '细节说明1', '45°无痕注胶拼角\n严丝合缝不渗水', 72, 1188, 286, 130, { fontSize: 30, fontWeight: 700, color: '#0F1D3A', align: 'center', lineHeight: 1.5 }, { zIndex: 6 }),
      makeText('dt2', '细节说明2', '静音阻尼把手\n10万次开合顺滑', 397, 1188, 286, 130, { fontSize: 30, fontWeight: 700, color: '#0F1D3A', align: 'center', lineHeight: 1.5 }, { zIndex: 6 }),
      makeText('dt3', '细节说明3', '氟碳哑光喷涂\n耐候抗晒不褪色', 722, 1188, 286, 130, { fontSize: 30, fontWeight: 700, color: '#0F1D3A', align: 'center', lineHeight: 1.5 }, { zIndex: 6 }),
    ],
    ['产品细节', '微距工艺', '圆图特写', '高品质'],
  ),

  // 40. 产品组合展示
  buildProduct(
    'prod-10-bundle-showcase',
    '产品组合展示',
    '淘宝',
    '全家福组合套装',
    1080,
    1440,
    { type: 'solid', color: '#F5F7FA' },
    [
      makeShape('s1', '顶部白色通栏', 'rect', 0, 0, 1080, 268, '#FFFFFF', { zIndex: 2, themeSlot: 'surface' }),
      makeText('t1', '标签', 'BUNDLE SET · 一站式整屋搭配', 64, 54, 620, 48, {
        fontSize: 30,
        fontWeight: 700,
        color: '#1A6BFF',
      }, { zIndex: 6, role: 'tag', themeSlot: 'primary' }),
      makeText('t2', '主标题', '全屋优选组合方案', 64, 114, 640, 102, {
        fontSize: 74,
        fontWeight: 900,
        color: '#0F1D3A',
      }, { zIndex: 8, role: 'mainTitle', themeSlot: 'textPrimary' }),
      makeShape('s2', '右上价格牌', 'roundedRect', 736, 74, 280, 138, '#1A6BFF', { zIndex: 5, borderRadius: 16, themeSlot: 'primary' }),
      makeText('t3', '套餐价', '套装价\n¥19,800', 736, 92, 280, 110, {
        fontSize: 38,
        fontWeight: 900,
        color: '#FFFFFF',
        align: 'center',
        lineHeight: 1.35,
      }, { zIndex: 7, role: 'price', themeSlot: 'textOnPrimary' }),

      // 1 Large + 3 Small Collage
      makeImage('i1', '核心主品图', 64, 306, 952, 520, {
        borderRadius: 18,
        placeholderLabel: '核心主品图（如客厅落地窗/主沙发）',
        placeholderBg: '#DCE8F8',
        zIndex: 4,
        role: 'productImage',
      }),
      makeImage('i2', '组合单品A', 64, 860, 298, 300, { borderRadius: 14, placeholderLabel: '搭配单品 01', placeholderBg: '#E2E8F0', zIndex: 4 }),
      makeImage('i3', '组合单品B', 391, 860, 298, 300, { borderRadius: 14, placeholderLabel: '搭配单品 02', placeholderBg: '#E2E8F0', zIndex: 4 }),
      makeImage('i4', '组合单品C', 718, 860, 298, 300, { borderRadius: 14, placeholderLabel: '搭配单品 03', placeholderBg: '#E2E8F0', zIndex: 4 }),

      makeShape('s3', '底部清单条', 'roundedRect', 64, 1196, 952, 180, '#0F1D3A', { zIndex: 4, borderRadius: 16, themeSlot: 'secondary' }),
      makeText('t4', '清单文字', '套装包含：主空间定制 + 3项精选配套单品\n统一色系交付 · 组合下单享整单立减', 100, 1234, 880, 110, {
        fontSize: 34,
        fontWeight: 700,
        color: '#FFFFFF',
        align: 'center',
        lineHeight: 1.6,
      }, { zIndex: 7, role: 'subtitle', themeSlot: 'textOnPrimary' }),
    ],
    ['产品组合', '套餐展示', '整屋搭配', '电商'],
  ),
];
