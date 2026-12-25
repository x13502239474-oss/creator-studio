import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Download,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Palette,
  Redo2,
  RefreshCw,
  Ruler,
  Save,
  ShieldCheck,
  Sliders,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import type {
  CanvasLayer,
  CoverTemplate,
  CustomFontRecord,
  EditorProject,
  PlatformPreset,
  ShapeKind,
} from '../types/editor';
import type { BrandProfile } from '../types/brand';
import { useHistory } from '../editor/history/useHistory';
import { CanvasWorkspace } from '../editor/canvas/CanvasWorkspace';
import { LayersPanel } from '../editor/layers/LayersPanel';
import { InspectorPanel } from '../editor/tools/InspectorPanel';
import { AdaptPlatformModal, ExportModal } from '../editor/export/ExportModal';
import { CURATED_PALETTES, PLATFORM_PRESETS } from '../editor/presets/platforms';
import {
  applyBrandToProject,
  applyColorPaletteToProject,
  applyQuickFillToProject,
  createProjectFromTemplate,
  makeImage,
  makeShape,
  makeText,
} from '../templates/factory';
import { BUILTIN_TEMPLATES, getTemplateById } from '../templates';
import { generateThumbnailDataUrl } from '../editor/canvas/renderEngine';
import { readFileAsDataUrl } from '../utils/file';
import { uid } from '../utils/id';
import type { ImageSavePreviewData } from '../components/CommonModals';

type LeftToolTab =
  | 'quickfill'
  | 'templates'
  | 'text'
  | 'image'
  | 'shapes'
  | 'background'
  | 'size'
  | 'brand'
  | 'layers'
  | 'inspector';

const SHAPE_CATALOG: Array<{ kind: ShapeKind; label: string }> = [
  { kind: 'rect', label: '矩形' },
  { kind: 'roundedRect', label: '圆角矩形' },
  { kind: 'circle', label: '圆形' },
  { kind: 'triangle', label: '三角形' },
  { kind: 'arrow', label: '箭头' },
  { kind: 'speechBubble', label: '对话框' },
  { kind: 'tag', label: '标签牌' },
  { kind: 'star', label: '星形' },
  { kind: 'underline', label: '下划线' },
  { kind: 'divider', label: '分割线' },
  { kind: 'highlightBlock', label: '高亮色块' },
  { kind: 'handCircle', label: '手绘圈' },
  { kind: 'handArrow', label: '手绘箭头' },
  { kind: 'numberBadge', label: '数字编号' },
  { kind: 'checkmark', label: '对勾图标' },
  { kind: 'warning', label: '警示符号' },
  { kind: 'iconSparkle', label: '星芒图标' },
  { kind: 'iconFire', label: '热火图标' },
  { kind: 'iconCrown', label: '皇冠图标' },
  { kind: 'iconShield', label: '盾牌认证' },
  { kind: 'iconPhone', label: '电话徽章' },
  { kind: 'iconWechat', label: '微信徽章' },
  { kind: 'iconLocation', label: '地址徽章' },
];

interface EditorPageProps {
  initialProject: EditorProject;
  brands: BrandProfile[];
  customSizes: PlatformPreset[];
  customFonts: CustomFontRecord[];
  onSaveProject: (project: EditorProject) => Promise<void>;
  onSaveAsCustomTemplate: (template: CoverTemplate) => Promise<void>;
  onSaveCustomSize: (preset: PlatformPreset) => Promise<void>;
  onImportFont: (file: File) => Promise<void>;
  onBack: () => void;
  onShowMobilePreview: (data: ImageSavePreviewData) => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const EditorPage: React.FC<EditorPageProps> = ({
  initialProject,
  brands,
  customSizes,
  customFonts,
  onSaveProject,
  onSaveAsCustomTemplate,
  onSaveCustomSize,
  onImportFont,
  onBack,
  onShowMobilePreview,
  onNotify,
}) => {
  const history = useHistory<EditorProject>(initialProject, 60);
  const project = history.state;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<LeftToolTab>('quickfill');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [adaptOpen, setAdaptOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Quick-fill state synced from current project
  const [qfTitle, setQfTitle] = useState('');
  const [qfSubtitle, setQfSubtitle] = useState('');
  const [qfKeywords, setQfKeywords] = useState('');
  const [qfTag, setQfTag] = useState('');
  const [qfBrand, setQfBrand] = useState('');
  const [qfAuthor, setQfAuthor] = useState('');
  const [qfPrice, setQfPrice] = useState('');

  // Custom size form
  const [customW, setCustomW] = useState(project.width);
  const [customH, setCustomH] = useState(project.height);
  const [lockRatio, setLockRatio] = useState(true);
  const [customSizeLabel, setCustomSizeLabel] = useState('我的常用尺寸');

  // Clipboard ref for Ctrl+C / Ctrl+V
  const clipboardRef = useRef<CanvasLayer[]>([]);

  useEffect(() => {
    history.reset(initialProject);
    setSelectedIds([]);
    setDirty(false);
    setCustomW(initialProject.width);
    setCustomH(initialProject.height);
    // Sync quick-fill fields
    const findRole = (role: string) =>
      initialProject.layers.find((l) => l.type === 'text' && l.role === role);
    const mt = findRole('mainTitle');
    const st = findRole('subtitle');
    const tg = findRole('tag');
    const br = findRole('brandName');
    const au = findRole('authorName');
    const pr = findRole('price');
    setQfTitle(mt && mt.type === 'text' ? mt.content : '');
    setQfSubtitle(st && st.type === 'text' ? st.content : '');
    setQfKeywords(mt && mt.type === 'text' ? (mt.style.highlightKeywords || []).join(', ') : '');
    setQfTag(tg && tg.type === 'text' ? tg.content : '');
    setQfBrand(br && br.type === 'text' ? br.content : '');
    setQfAuthor(au && au.type === 'text' ? au.content : '');
    setQfPrice(pr && pr.type === 'text' ? pr.content : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProject.id]);

  const updateProject = (updater: (p: EditorProject) => EditorProject, record = true) => {
    history.set((prev) => ({ ...updater(prev), updatedAt: Date.now() }), record);
    setDirty(true);
  };

  const updateLayers = (updater: (layers: CanvasLayer[]) => CanvasLayer[], record = true) => {
    updateProject((p) => ({ ...p, layers: updater(p.layers) }), record);
  };

  // Debounced auto-save to IndexedDB
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(async () => {
      try {
        const thumb = await generateThumbnailDataUrl(project, 260);
        await onSaveProject({ ...project, thumbnail: thumb });
        setDirty(false);
      } catch {
        // Ignore silent auto-save failure
      }
    }, 2400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, dirty]);

  const handleManualSave = async () => {
    setSaving(true);
    try {
      const thumb = await generateThumbnailDataUrl(project, 300);
      await onSaveProject({ ...project, thumbnail: thumb });
      setDirty(false);
      onNotify('项目已保存到本地 IndexedDB', 'success');
    } catch {
      onNotify('保存失败，请检查浏览器存储空间', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (dirty) {
      const ok = window.confirm('当前封面有未保存的修改，是否先自动保存后返回？\n点击「确定」保存并返回，点击「取消」留在编辑器。');
      if (!ok) return;
      handleManualSave().finally(() => onBack());
      return;
    }
    onBack();
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        history.undo();
      } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        history.redo();
      } else if (mod && e.key.toLowerCase() === 'c') {
        if (selectedIds.length) {
          clipboardRef.current = JSON.parse(
            JSON.stringify(project.layers.filter((l) => selectedIds.includes(l.id))),
          );
          onNotify(`已复制 ${clipboardRef.current.length} 个图层`, 'info');
        }
      } else if (mod && e.key.toLowerCase() === 'v') {
        if (clipboardRef.current.length) {
          e.preventDefault();
          const maxZ = project.layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
          const pasted = clipboardRef.current.map((l, idx) => ({
            ...JSON.parse(JSON.stringify(l)),
            id: uid('layer'),
            x: l.x + 28,
            y: l.y + 28,
            zIndex: maxZ + idx + 1,
            locked: false,
          }));
          updateLayers((prev) => [...prev, ...pasted], true);
          setSelectedIds(pasted.map((l) => l.id));
        }
      } else if (mod && e.key.toLowerCase() === 'd') {
        if (selectedIds.length) {
          e.preventDefault();
          const maxZ = project.layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
          const copies = project.layers
            .filter((l) => selectedIds.includes(l.id))
            .map((l, idx) => ({
              ...JSON.parse(JSON.stringify(l)),
              id: uid('layer'),
              name: `${l.name} 副本`,
              x: l.x + 24,
              y: l.y + 24,
              zIndex: maxZ + idx + 1,
              locked: false,
            }));
          updateLayers((prev) => [...prev, ...copies], true);
          setSelectedIds(copies.map((c) => c.id));
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length) {
          e.preventDefault();
          updateLayers((prev) => prev.filter((l) => !selectedIds.includes(l.id)), true);
          setSelectedIds([]);
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedIds.length) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateLayers(
          (prev) =>
            prev.map((l) =>
              selectedIds.includes(l.id) && !l.locked ? { ...l, x: l.x + dx, y: l.y + dy } : l,
            ),
          true,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, project.layers]);

  // Add elements
  const addTextPreset = (preset: 'mainTitle' | 'subtitle' | 'body' | 'tag' | 'price' | 'number' | 'badge') => {
    const maxZ = project.layers.reduce((m, l) => Math.max(m, l.zIndex), 10);
    const cx = Math.round(project.width * 0.12);
    const cy = Math.round(project.height * 0.35);
    const w = Math.round(project.width * 0.76);

    const defs: Record<typeof preset, () => CanvasLayer> = {
      mainTitle: () =>
        makeText(uid('txt'), '主标题', '点击双击编辑主标题', cx, cy, w, 160, {
          fontSize: 88,
          fontWeight: 900,
          color: '#0F1D3A',
        }, { zIndex: maxZ + 1, role: 'mainTitle' }),
      subtitle: () =>
        makeText(uid('txt'), '副标题', '补充副标题或核心价值说明', cx, cy + 160, w, 96, {
          fontSize: 42,
          fontWeight: 600,
          color: '#475569',
        }, { zIndex: maxZ + 1, role: 'subtitle' }),
      body: () =>
        makeText(uid('txt'), '正文段落', '输入详细要点、操作步骤或产品特点介绍，支持中文自动换行。', cx, cy + 220, w, 180, {
          fontSize: 34,
          fontWeight: 500,
          color: '#1E293B',
          lineHeight: 1.6,
        }, { zIndex: maxZ + 1, role: 'body' }),
      tag: () =>
        makeText(uid('txt'), '胶囊标签', '精选干货 · 必看', cx, 96, 340, 74, {
          fontSize: 32,
          fontWeight: 800,
          color: '#FFFFFF',
          backgroundColor: '#1A6BFF',
          backgroundRadius: 12,
          align: 'center',
        }, { zIndex: maxZ + 1, role: 'tag' }),
      price: () =>
        makeText(uid('txt'), '价格标签', '¥299', cx, cy, 320, 120, {
          fontSize: 92,
          fontWeight: 900,
          color: '#DC2626',
        }, { zIndex: maxZ + 1, role: 'price' }),
      number: () =>
        makeText(uid('txt'), '醒目数字', '01', cx, cy, 240, 220, {
          fontSize: 180,
          fontWeight: 900,
          color: '#1A6BFF',
        }, { zIndex: maxZ + 1, role: 'number' }),
      badge: () =>
        makeText(uid('txt'), '角标文字', 'NEW 新品', project.width - 280, 64, 220, 66, {
          fontSize: 30,
          fontWeight: 800,
          color: '#FFFFFF',
          backgroundColor: '#0F1D3A',
          backgroundRadius: 8,
          align: 'center',
        }, { zIndex: maxZ + 1, role: 'tag' }),
    };

    const layer = defs[preset]();
    updateLayers((prev) => [...prev, layer], true);
    setSelectedIds([layer.id]);
    setMobileDrawerOpen(false);
  };

  const addUploadedImage = async (file: File, role?: 'productImage' | 'brandLogo') => {
    const dataUrl = await readFileAsDataUrl(file);
    const maxZ = project.layers.reduce((m, l) => Math.max(m, l.zIndex), 10);
    const w = role === 'brandLogo' ? Math.round(project.width * 0.16) : Math.round(project.width * 0.62);
    const h = role === 'brandLogo' ? w : Math.round(project.height * 0.42);
    const layer = makeImage(
      uid('img'),
      role === 'brandLogo' ? '品牌 Logo' : file.name.replace(/\.[^.]+$/, ''),
      Math.round((project.width - w) / 2),
      Math.round((project.height - h) / 2),
      w,
      h,
      { src: dataUrl, borderRadius: 14, zIndex: maxZ + 1, role },
    );
    updateLayers((prev) => [...prev, layer], true);
    setSelectedIds([layer.id]);
    setMobileDrawerOpen(false);
  };

  const addShapeElement = (kind: ShapeKind, label: string) => {
    const maxZ = project.layers.reduce((m, l) => Math.max(m, l.zIndex), 10);
    const isLine = kind === 'underline' || kind === 'divider';
    const w = isLine ? Math.round(project.width * 0.5) : 200;
    const h = isLine ? 16 : kind === 'arrow' || kind === 'handArrow' ? 120 : 200;
    const layer = makeShape(
      uid('shp'),
      label,
      kind,
      Math.round((project.width - w) / 2),
      Math.round((project.height - h) / 2),
      w,
      h,
      '#1A6BFF',
      { zIndex: maxZ + 1, borderRadius: 16, badgeText: '01' },
    );
    updateLayers((prev) => [...prev, layer], true);
    setSelectedIds([layer.id]);
    setMobileDrawerOpen(false);
  };

  const currentSafeArea = useMemo(() => {
    const match = [...PLATFORM_PRESETS, ...customSizes].find(
      (p) => p.id === project.platformId || (p.width === project.width && p.height === project.height),
    );
    return (
      match?.safeArea || {
        id: 'default-safe',
        name: '通用留白安全区',
        top: 0.08,
        bottom: 0.12,
        left: 0.06,
        right: 0.06,
      }
    );
  }, [project.platformId, project.width, project.height, customSizes]);

  const applyQuickFillNow = (extra?: { bgImage?: string; productImage?: string; brandLogo?: string }) => {
    updateProject(
      (p) =>
        applyQuickFillToProject(p, {
          mainTitle: qfTitle,
          subtitle: qfSubtitle,
          highlightKeywords: qfKeywords,
          tag: qfTag,
          brandName: qfBrand,
          authorName: qfAuthor,
          price: qfPrice,
          ...extra,
        }),
      true,
    );
    onNotify('已实时更新画布内容', 'success');
  };

  const restoreOriginalTemplate = () => {
    if (!project.templateId) {
      onNotify('当前为空白创建项目，无原始模板可恢复', 'info');
      return;
    }
    const tpl = getTemplateById(project.templateId);
    if (!tpl) return;
    if (!window.confirm('确定恢复到该模板的初始排版状态吗？（可用撤销找回）')) return;
    const fresh = createProjectFromTemplate(tpl);
    updateProject(
      (p) => ({
        ...p,
        width: fresh.width,
        height: fresh.height,
        background: fresh.background,
        layers: fresh.layers,
      }),
      true,
    );
    setSelectedIds([]);
    onNotify('已恢复初始模板排版', 'success');
  };

  const renderLeftPanelContent = (tab: LeftToolTab) => {
    if (tab === 'inspector') {
      return (
        <InspectorPanel
          project={project}
          selectedIds={selectedIds}
          customFonts={customFonts}
          onImportFont={onImportFont}
          onUpdateLayers={updateLayers}
        />
      );
    }

    if (tab === 'quickfill') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="cs-alert cs-alert-info">
            快速填写文案或上传主图/底图，即可实时替换当前模板示例内容，不破坏原始设计布局。
          </div>

          <label className="cs-field" style={{ marginBottom: 0 }}>
            <span className="cs-label">主标题</span>
            <textarea className="cs-textarea" style={{ minHeight: 62 }} value={qfTitle} onChange={(e) => setQfTitle(e.target.value)} placeholder="输入封面核心主标题" />
          </label>
          <label className="cs-field" style={{ marginBottom: 0 }}>
            <span className="cs-label">副标题</span>
            <input className="cs-input" value={qfSubtitle} onChange={(e) => setQfSubtitle(e.target.value)} placeholder="输入副标题 / 卖点补充" />
          </label>
          <label className="cs-field" style={{ marginBottom: 0 }}>
            <span className="cs-label">重点高亮关键词（逗号分隔）</span>
            <input className="cs-input" value={qfKeywords} onChange={(e) => setQfKeywords(e.target.value)} placeholder="如：3个技巧, 90%" />
          </label>
          <div className="cs-grid-2">
            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">标签</span>
              <input className="cs-input" value={qfTag} onChange={(e) => setQfTag(e.target.value)} placeholder="干货必看" />
            </label>
            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">价格</span>
              <input className="cs-input" value={qfPrice} onChange={(e) => setQfPrice(e.target.value)} placeholder="¥299" />
            </label>
          </div>
          <div className="cs-grid-2">
            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">品牌名称</span>
              <input className="cs-input" value={qfBrand} onChange={(e) => setQfBrand(e.target.value)} placeholder="品牌名" />
            </label>
            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">作者名称</span>
              <input className="cs-input" value={qfAuthor} onChange={(e) => setQfAuthor(e.target.value)} placeholder="作者/账号名" />
            </label>
          </div>

          <button className="cs-btn cs-btn-primary" onClick={() => applyQuickFillNow()}>
            <Wand2 size={15} /> 一键替换模板文字
          </button>

          <div className="cs-grid-3" style={{ gap: 6 }}>
            <label className="cs-btn cs-btn-sm" style={{ flexDirection: 'column', height: 52 }}>
              <span>换背景图</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) applyQuickFillNow({ bgImage: await readFileAsDataUrl(f) });
                  e.target.value = '';
                }}
              />
            </label>
            <label className="cs-btn cs-btn-sm" style={{ flexDirection: 'column', height: 52 }}>
              <span>传产品图</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) applyQuickFillNow({ productImage: await readFileAsDataUrl(f) });
                  e.target.value = '';
                }}
              />
            </label>
            <label className="cs-btn cs-btn-sm" style={{ flexDirection: 'column', height: 52 }}>
              <span>传 Logo</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) applyQuickFillNow({ brandLogo: await readFileAsDataUrl(f) });
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 10 }}>
            <div className="cs-label" style={{ marginBottom: 6 }}>
              一键切换专业配色方案
              <button
                className="cs-btn cs-btn-ghost cs-btn-sm"
                style={{ padding: '2px 6px', minHeight: 22 }}
                onClick={() => {
                  const pick = CURATED_PALETTES[Math.floor(Math.random() * CURATED_PALETTES.length)];
                  updateProject((p) => applyColorPaletteToProject(p, pick), true);
                  onNotify(`已切换配色：${pick.name}`, 'success');
                }}
              >
                <RefreshCw size={12} /> 随机配色
              </button>
            </div>
            <div className="cs-grid-2" style={{ gap: 6 }}>
              {CURATED_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  className="cs-btn cs-btn-sm"
                  style={{ justifyContent: 'flex-start', gap: 6 }}
                  onClick={() => {
                    updateProject((p) => applyColorPaletteToProject(p, pal), true);
                    onNotify(`已应用配色：${pal.name}`, 'success');
                  }}
                >
                  <span style={{ display: 'inline-flex', gap: 2 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: pal.bg, border: '1px solid #cbd5e1' }} />
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: pal.primary }} />
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: pal.secondary }} />
                  </span>
                  {pal.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'templates') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="cs-muted">点击任意模板即可一键套用到当前画布（支持撤销）：</div>
          {BUILTIN_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              className="cs-btn"
              style={{ justifyContent: 'space-between', textAlign: 'left', padding: '8px 10px' }}
              onClick={() => {
                const fresh = createProjectFromTemplate(tpl);
                updateProject(
                  (p) => ({
                    ...p,
                    name: tpl.name,
                    templateId: tpl.id,
                    width: fresh.width,
                    height: fresh.height,
                    background: fresh.background,
                    layers: fresh.layers,
                  }),
                  true,
                );
                setSelectedIds([]);
                setMobileDrawerOpen(false);
                onNotify(`已切换模板：${tpl.name}`, 'success');
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{tpl.name}</div>
                <div className="cs-muted">{tpl.categoryLabel} · {tpl.platform}</div>
              </div>
              <span className="cs-chip">{tpl.width}×{tpl.height}</span>
            </button>
          ))}
        </div>
      );
    }

    if (tab === 'text') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="cs-muted">点击添加到画布，双击画布文字即可直接编辑：</div>
          <button className="cs-btn cs-btn-primary" onClick={() => addTextPreset('mainTitle')}>+ 添加大号主标题</button>
          <button className="cs-btn" onClick={() => addTextPreset('subtitle')}>+ 添加副标题</button>
          <button className="cs-btn" onClick={() => addTextPreset('body')}>+ 添加正文段落</button>
          <div className="cs-grid-2">
            <button className="cs-btn" onClick={() => addTextPreset('tag')}>+ 胶囊标签</button>
            <button className="cs-btn" onClick={() => addTextPreset('price')}>+ 价格大字</button>
            <button className="cs-btn" onClick={() => addTextPreset('number')}>+ 超大数字</button>
            <button className="cs-btn" onClick={() => addTextPreset('badge')}>+ 顶部角标</button>
          </div>
          <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 10, marginTop: 4 }}>
            <label className="cs-btn cs-btn-soft" style={{ width: '100%' }}>
              导入本地自定义字体 (.ttf/.otf/.woff2)
              <input
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportFont(f);
                  e.target.value = '';
                }}
              />
            </label>
            <div className="cs-muted" style={{ marginTop: 6 }}>
              已导入 {customFonts.length} 个本地授权字体，完全离线可用。
            </div>
          </div>
        </div>
      );
    }

    if (tab === 'image') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label className="cs-btn cs-btn-primary" style={{ width: '100%' }}>
            <ImageIcon size={15} /> 上传图片到画布 (JPG/PNG/WebP)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) addUploadedImage(f, 'productImage');
                e.target.value = '';
              }}
            />
          </label>
          <label className="cs-btn" style={{ width: '100%' }}>
            上传透明品牌 Logo
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) addUploadedImage(f, 'brandLogo');
                e.target.value = '';
              }}
            />
          </label>
          <div className="cs-alert cs-alert-info">
            所有图片均在本地浏览器加载与渲染，绝对不上传服务器。选中图片后可在右侧面板裁剪圆角/圆形、调色或替换。
          </div>
        </div>
      );
    }

    if (tab === 'shapes') {
      return (
        <div>
          <div className="cs-muted" style={{ marginBottom: 8 }}>内置 23 款原创矢量图形与装饰元素，均可自由调色缩放：</div>
          <div className="cs-grid-2" style={{ gap: 6 }}>
            {SHAPE_CATALOG.map((item) => (
              <button
                key={item.kind}
                className="cs-btn cs-btn-sm"
                style={{ justifyContent: 'flex-start' }}
                onClick={() => addShapeElement(item.kind, item.label)}
              >
                + {item.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (tab === 'background') {
      const bg = project.background;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="cs-field" style={{ marginBottom: 0 }}>
            <span className="cs-label">画布纯色背景</span>
            <div className="cs-color-row">
              <input
                type="color"
                className="cs-color-picker"
                value={bg.color.startsWith('#') ? bg.color : '#FFFFFF'}
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    background: { ...p.background, type: 'solid', color: e.target.value },
                  }))
                }
              />
              <input
                className="cs-input"
                value={bg.color}
                onChange={(e) =>
                  updateProject((p) => ({
                    ...p,
                    background: { ...p.background, type: 'solid', color: e.target.value },
                  }))
                }
              />
            </div>
          </div>

          <div className="cs-row-wrap" style={{ gap: 6 }}>
            {['#FFFFFF', '#F5F7FA', '#0F1D3A', '#0B0F19', '#1A6BFF', '#DC2626', '#EFF5FF', '#F8F5F0'].map((c) => (
              <button
                key={c}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: c,
                  border: '1px solid #cbd5e1',
                }}
                onClick={() =>
                  updateProject((p) => ({ ...p, background: { ...p.background, type: 'solid', color: c } }))
                }
                title={c}
              />
            ))}
            <button
              className="cs-btn cs-btn-sm"
              onClick={() =>
                updateProject((p) => ({ ...p, background: { ...p.background, type: 'transparent' } }))
              }
            >
              透明画布
            </button>
          </div>

          <label className="cs-btn cs-btn-primary" style={{ width: '100%' }}>
            上传背景底图
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const dataUrl = await readFileAsDataUrl(f);
                updateProject((p) => ({
                  ...p,
                  background: {
                    ...p.background,
                    type: 'image',
                    imageSrc: dataUrl,
                    imageFit: 'cover',
                    imageOpacity: 1,
                  },
                }));
                e.target.value = '';
              }}
            />
          </label>

          {bg.type === 'image' && bg.imageSrc && (
            <>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">底图填充模式</span>
                <select
                  className="cs-select"
                  value={bg.imageFit || 'cover'}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      background: { ...p.background, imageFit: e.target.value as 'cover' | 'contain' | 'stretch' },
                    }))
                  }
                >
                  <option value="cover">等比覆盖（推荐）</option>
                  <option value="contain">等比完整显示</option>
                  <option value="stretch">拉伸填充</option>
                </select>
              </label>

              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">压暗遮罩透明度 {Math.round((bg.overlayOpacity || 0) * 100)}%</span>
                <input
                  type="range"
                  min={0}
                  max={85}
                  className="cs-range"
                  value={Math.round((bg.overlayOpacity || 0) * 100)}
                  onChange={(e) =>
                    updateProject(
                      (p) => ({
                        ...p,
                        background: {
                          ...p.background,
                          overlayColor: p.background.overlayColor || '#0F1D3A',
                          overlayOpacity: Number(e.target.value) / 100,
                        },
                      }),
                      false,
                    )
                  }
                />
              </label>

              <button
                className="cs-btn cs-btn-danger cs-btn-sm"
                onClick={() =>
                  updateProject((p) => ({
                    ...p,
                    background: { type: 'solid', color: p.background.color || '#FFFFFF' },
                  }))
                }
              >
                移除背景图片
              </button>
            </>
          )}
        </div>
      );
    }

    if (tab === 'size') {
      const allPresets = [...PLATFORM_PRESETS, ...customSizes];
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="cs-btn cs-btn-primary" onClick={() => setAdaptOpen(true)}>
            <Sparkles size={15} /> 一键适配其他平台尺寸
          </button>

          <div style={{ background: 'var(--cs-surface-subtle)', padding: 10, borderRadius: 8, border: '1px solid var(--cs-border)' }}>
            <div className="cs-label" style={{ marginBottom: 6 }}>自定义画布尺寸 (px)</div>
            <div className="cs-grid-2">
              <input
                type="number"
                className="cs-input"
                value={customW}
                min={200}
                max={4096}
                onChange={(e) => {
                  const nw = Math.max(200, Number(e.target.value) || 1080);
                  if (lockRatio) {
                    const ratio = project.height / Math.max(1, project.width);
                    setCustomH(Math.round(nw * ratio));
                  }
                  setCustomW(nw);
                }}
              />
              <input
                type="number"
                className="cs-input"
                value={customH}
                min={200}
                max={4096}
                onChange={(e) => {
                  const nh = Math.max(200, Number(e.target.value) || 1440);
                  if (lockRatio) {
                    const ratio = project.width / Math.max(1, project.height);
                    setCustomW(Math.round(nh * ratio));
                  }
                  setCustomH(nh);
                }}
              />
            </div>
            <label className="cs-row" style={{ fontSize: 12, marginTop: 6 }}>
              <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} />
              锁定宽高比例
            </label>
            <div className="cs-row" style={{ marginTop: 8 }}>
              <button
                className="cs-btn cs-btn-primary cs-btn-sm"
                style={{ flex: 1 }}
                onClick={() => {
                  updateProject((p) => ({ ...p, width: customW, height: customH }), true);
                  onNotify(`画布已调整为 ${customW}×${customH}`, 'success');
                }}
              >
                应用尺寸
              </button>
              <button
                className="cs-btn cs-btn-sm"
                onClick={async () => {
                  const preset: PlatformPreset = {
                    id: uid('size'),
                    platform: '自定义',
                    label: customSizeLabel || `自定义 ${customW}×${customH}`,
                    ratioLabel: '自定义',
                    width: customW,
                    height: customH,
                  };
                  await onSaveCustomSize(preset);
                  onNotify('已保存到常用尺寸', 'success');
                }}
              >
                存为预设
              </button>
            </div>
            <input
              className="cs-input"
              style={{ marginTop: 6, fontSize: 12 }}
              value={customSizeLabel}
              onChange={(e) => setCustomSizeLabel(e.target.value)}
              placeholder="自定义预设名称"
            />
          </div>

          <div className="cs-muted">常用平台推荐尺寸预设（非永久官方标准，可随时微调）：</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {allPresets.map((preset) => (
              <button
                key={preset.id}
                className={`cs-btn cs-btn-sm ${project.width === preset.width && project.height === preset.height ? 'cs-btn-soft' : ''}`}
                style={{ justifyContent: 'space-between', padding: '7px 10px' }}
                onClick={() => {
                  updateProject((p) => ({ ...p, width: preset.width, height: preset.height, platformId: preset.id }), true);
                  setCustomW(preset.width);
                  setCustomH(preset.height);
                  onNotify(`已切换画布：${preset.label}`, 'success');
                }}
              >
                <span>{preset.label}</span>
                <span className="cs-muted">{preset.width}×{preset.height}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (tab === 'brand') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="cs-alert cs-alert-info">
            一键将品牌方案中的 Logo、品牌名称、主题色与字体套用到当前封面。
          </div>
          {brands.length === 0 ? (
            <div className="cs-muted">暂未创建品牌方案，可前往左侧「品牌素材库」新建您的品牌资产。</div>
          ) : (
            brands.map((brand) => (
              <div
                key={brand.id}
                style={{
                  border: '1px solid var(--cs-border)',
                  borderRadius: 10,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div className="cs-row" style={{ justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 700 }}>{brand.name}</div>
                  <div className="cs-row" style={{ gap: 3 }}>
                    <span style={{ width: 14, height: 14, borderRadius: 3, background: brand.primaryColor }} />
                    <span style={{ width: 14, height: 14, borderRadius: 3, background: brand.secondaryColor }} />
                  </div>
                </div>
                <div className="cs-muted">{brand.slogan || '暂无品牌口号'}</div>
                <button
                  className="cs-btn cs-btn-primary cs-btn-sm"
                  onClick={() => {
                    updateProject((p) => applyBrandToProject(p, brand), true);
                    onNotify(`已一键应用品牌方案：${brand.name}`, 'success');
                  }}
                >
                  一键应用到当前封面
                </button>
              </div>
            ))
          )}
        </div>
      );
    }

    // layers tab
    return (
      <LayersPanel
        layers={project.layers}
        selectedIds={selectedIds}
        onSelectIds={setSelectedIds}
        onUpdateLayers={updateLayers}
      />
    );
  };

  const RAIL_ITEMS: Array<{ id: LeftToolTab; label: string; icon: React.ReactNode }> = [
    { id: 'quickfill', label: '一键生成', icon: <Wand2 size={18} /> },
    { id: 'templates', label: '模板', icon: <LayoutTemplate size={18} /> },
    { id: 'text', label: '文字', icon: <Type size={18} /> },
    { id: 'image', label: '图片', icon: <ImageIcon size={18} /> },
    { id: 'shapes', label: '图形', icon: <Shapes size={18} /> },
    { id: 'background', label: '背景', icon: <Palette size={18} /> },
    { id: 'size', label: '尺寸', icon: <Ruler size={18} /> },
    { id: 'brand', label: '品牌', icon: <ShieldCheck size={18} /> },
    { id: 'layers', label: '图层', icon: <Layers size={18} /> },
  ];

  const MOBILE_TOOLS: Array<{ id: LeftToolTab; label: string; icon: React.ReactNode }> = [
    { id: 'text', label: '文字', icon: <Type size={17} /> },
    { id: 'image', label: '图片', icon: <ImageIcon size={17} /> },
    { id: 'background', label: '背景', icon: <Palette size={17} /> },
    { id: 'shapes', label: '图形', icon: <Shapes size={17} /> },
    { id: 'layers', label: '图层', icon: <Layers size={17} /> },
    { id: 'templates', label: '模板', icon: <LayoutTemplate size={17} /> },
    { id: 'inspector', label: '属性', icon: <Sliders size={17} /> },
    { id: 'quickfill', label: '快填', icon: <Wand2 size={17} /> },
  ];

  return (
    <div className="cs-editor-shell">
      {/* Top Studio Bar */}
      <header className="cs-editor-topbar">
        <div className="cs-row" style={{ minWidth: 0, flex: 1 }}>
          <button className="cs-btn cs-btn-ghost cs-btn-sm" onClick={handleBack} title="返回工作台">
            <ArrowLeft size={16} />
            <span className="cs-hide-xs">返回</span>
          </button>
          <input
            className="cs-input"
            style={{ maxWidth: 200, fontWeight: 700, padding: '5px 8px' }}
            value={project.name}
            onChange={(e) => updateProject((p) => ({ ...p, name: e.target.value }), false)}
            aria-label="项目名称"
          />
          <span className="cs-chip" style={{ flexShrink: 0 }}>
            {project.width}×{project.height}
          </span>
        </div>

        <div className="cs-row" style={{ gap: 4 }}>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" disabled={!history.canUndo} onClick={history.undo} title="撤销 (Ctrl+Z)">
            <Undo2 size={16} />
          </button>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" disabled={!history.canRedo} onClick={history.redo} title="重做 (Ctrl+Y)">
            <Redo2 size={16} />
          </button>
          <button
            className={`cs-btn cs-btn-sm ${showGrid ? 'cs-btn-soft' : 'cs-btn-ghost'}`}
            onClick={() => setShowGrid((v) => !v)}
            title="显示/隐藏参考网格"
          >
            <Grid size={15} />
          </button>
          <button
            className={`cs-btn cs-btn-sm ${showSafeArea ? 'cs-btn-soft' : 'cs-btn-ghost'}`}
            onClick={() => setShowSafeArea((v) => !v)}
            title="显示平台安全区域辅助线（不导出）"
          >
            安全区
          </button>
          <button
            className={`cs-btn cs-btn-sm ${snapEnabled ? 'cs-btn-soft' : 'cs-btn-ghost'}`}
            onClick={() => setSnapEnabled((v) => !v)}
            title="自动吸附参考线"
          >
            吸附
          </button>
          <button
            className="cs-btn cs-btn-ghost cs-btn-sm"
            onClick={restoreOriginalTemplate}
            title="恢复原始模板"
          >
            <RefreshCw size={14} />
          </button>
          <button
            className="cs-btn cs-btn-ghost cs-btn-sm"
            onClick={() => {
              if (window.confirm('确定清空当前画布上的全部图层吗？（可撤销）')) {
                updateLayers(() => [], true);
                setSelectedIds([]);
              }
            }}
            title="清空画布"
          >
            <Trash2 size={14} />
          </button>
          <button
            className="cs-btn cs-btn-sm"
            onClick={async () => {
              const thumb = await generateThumbnailDataUrl(project, 320);
              const tpl: CoverTemplate = {
                id: uid('ctpl'),
                name: `${project.name}（自建模板）`,
                category: 'cover',
                categoryLabel: '我的模板',
                platform: '自定义',
                styleTag: '个人沉淀',
                width: project.width,
                height: project.height,
                background: JSON.parse(JSON.stringify(project.background)),
                layers: JSON.parse(JSON.stringify(project.layers)),
                tags: ['自定义模板'],
                thumbnail: thumb,
                editableFields: [],
              };
              await onSaveAsCustomTemplate(tpl);
              onNotify('已保存到「我的模板」库，下次可直接复用', 'success');
            }}
            title="将当前排版存为复用模板"
          >
            <BookmarkPlus size={14} /> 存模板
          </button>
          <button className="cs-btn cs-btn-sm" disabled={saving} onClick={handleManualSave}>
            <Save size={14} /> {dirty ? '保存*' : '已保存'}
          </button>
          <button className="cs-btn cs-btn-primary cs-btn-sm" onClick={() => setExportOpen(true)}>
            <Download size={14} /> 导出
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop / Full Canvas Mobile */}
      <div className="cs-editor-body">
        {/* Desktop Left Rail */}
        <aside className="cs-editor-left-rail">
          {RAIL_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`cs-rail-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        {/* Desktop Left Tool Drawer */}
        <aside className="cs-editor-left-drawer">
          <div className="cs-drawer-header">
            <span>{RAIL_ITEMS.find((i) => i.id === activeTab)?.label || '工具'}</span>
          </div>
          <div className="cs-drawer-body">{renderLeftPanelContent(activeTab)}</div>
        </aside>

        {/* Center Interactive Canvas Stage */}
        <CanvasWorkspace
          project={project}
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          onUpdateLayers={updateLayers}
          onCommitCheckpoint={() => history.commitCheckpoint()}
          showGrid={showGrid}
          showSafeArea={showSafeArea}
          safeArea={currentSafeArea}
          snapEnabled={snapEnabled}
        />

        {/* Desktop Right Property Inspector */}
        <aside className="cs-editor-inspector">
          <div className="cs-drawer-header">
            <span>属性编辑面板</span>
            {selectedIds.length > 0 && (
              <span className="cs-chip cs-chip-primary">已选 {selectedIds.length}</span>
            )}
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <InspectorPanel
              project={project}
              selectedIds={selectedIds}
              customFonts={customFonts}
              onImportFont={onImportFont}
              onUpdateLayers={updateLayers}
            />
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Editor Toolbar */}
      <div className="cs-editor-mobile-toolbar">
        {MOBILE_TOOLS.map((tool) => (
          <button
            key={tool.id}
            className={`cs-mobile-tool-btn ${mobileDrawerOpen && activeTab === tool.id ? 'active' : ''}`}
            onClick={() => {
              if (mobileDrawerOpen && activeTab === tool.id) {
                setMobileDrawerOpen(false);
              } else {
                setActiveTab(tool.id);
                setMobileDrawerOpen(true);
              }
            }}
          >
            {tool.icon}
            <span>{tool.label}</span>
          </button>
        ))}
        <button className="cs-mobile-tool-btn" onClick={() => setExportOpen(true)}>
          <Download size={17} color="#1A6BFF" />
          <span style={{ color: '#1A6BFF', fontWeight: 700 }}>导出</span>
        </button>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileDrawerOpen && (
        <div className="cs-mobile-sheet-backdrop" onClick={() => setMobileDrawerOpen(false)}>
          <div className="cs-mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="cs-drawer-header">
              <span>{MOBILE_TOOLS.find((t) => t.id === activeTab)?.label || '编辑面板'}</span>
              <button className="cs-btn cs-btn-ghost cs-btn-sm" onClick={() => setMobileDrawerOpen(false)}>
                <X size={16} /> 收起查看画布
              </button>
            </div>
            <div className="cs-drawer-body">{renderLeftPanelContent(activeTab)}</div>
          </div>
        </div>
      )}

      {/* Export Center Modal */}
      <ExportModal
        open={exportOpen}
        project={project}
        defaultWatermarkText={brands[0]?.defaultWatermarkText}
        onClose={() => setExportOpen(false)}
        onShowMobilePreview={onShowMobilePreview}
        onNotify={onNotify}
      />

      {/* Multi-Platform Adaptation Modal */}
      <AdaptPlatformModal
        open={adaptOpen}
        project={project}
        onClose={() => setAdaptOpen(false)}
        onOpenAdapted={(adapted) => {
          history.set(adapted, true);
          setSelectedIds([]);
          setDirty(true);
        }}
        onSaveAdapted={async (adapted) => {
          const thumb = await generateThumbnailDataUrl(adapted, 280);
          await onSaveProject({ ...adapted, thumbnail: thumb });
        }}
        onNotify={onNotify}
      />
    </div>
  );
};
