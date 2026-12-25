import React from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalSpaceAround,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalSpaceAround,
  FlipHorizontal2,
  FlipVertical2,
  Upload,
} from 'lucide-react';
import type {
  CanvasLayer,
  CustomFontRecord,
  EditorProject,
  ImageLayer,
  ShapeLayer,
  TextLayer,
} from '../../types/editor';
import { SYSTEM_FONTS } from '../presets/platforms';
import { readFileAsDataUrl } from '../../utils/file';

interface InspectorPanelProps {
  project: EditorProject;
  selectedIds: string[];
  customFonts: CustomFontRecord[];
  onImportFont: (file: File) => void;
  onUpdateLayers: (updater: (layers: CanvasLayer[]) => CanvasLayer[], recordHistory?: boolean) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  project,
  selectedIds,
  customFonts,
  onImportFont,
  onUpdateLayers,
}) => {
  const selected = project.layers.filter((l) => selectedIds.includes(l.id));
  const layer = selected.length === 1 ? selected[0] : null;

  const patchLayer = (id: string, updater: (l: CanvasLayer) => CanvasLayer, record = true) => {
    onUpdateLayers((prev) => prev.map((item) => (item.id === id ? updater(item) : item)), record);
  };

  // Alignment & Distribution helpers
  const alignSelected = (
    mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom' | 'distH' | 'distV',
  ) => {
    if (!selected.length) return;
    onUpdateLayers((prev) => {
      const targets = prev.filter((l) => selectedIds.includes(l.id) && !l.locked);
      if (!targets.length) return prev;

      if (mode === 'distH' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.x - b.x);
        const minX = sorted[0].x;
        const maxRight = sorted[sorted.length - 1].x + sorted[sorted.length - 1].width;
        const sumW = sorted.reduce((s, l) => s + l.width, 0);
        const gap = (maxRight - minX - sumW) / (sorted.length - 1);
        const mapX = new Map<string, number>();
        let cur = minX;
        sorted.forEach((l) => {
          mapX.set(l.id, Math.round(cur));
          cur += l.width + gap;
        });
        return prev.map((l) => (mapX.has(l.id) ? { ...l, x: mapX.get(l.id)! } : l));
      }

      if (mode === 'distV' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.y - b.y);
        const minY = sorted[0].y;
        const maxBottom = sorted[sorted.length - 1].y + sorted[sorted.length - 1].height;
        const sumH = sorted.reduce((s, l) => s + l.height, 0);
        const gap = (maxBottom - minY - sumH) / (sorted.length - 1);
        const mapY = new Map<string, number>();
        let cur = minY;
        sorted.forEach((l) => {
          mapY.set(l.id, Math.round(cur));
          cur += l.height + gap;
        });
        return prev.map((l) => (mapY.has(l.id) ? { ...l, y: mapY.get(l.id)! } : l));
      }

      return prev.map((l) => {
        if (!selectedIds.includes(l.id) || l.locked) return l;
        if (mode === 'left') return { ...l, x: 48 };
        if (mode === 'centerX') return { ...l, x: Math.round((project.width - l.width) / 2) };
        if (mode === 'right') return { ...l, x: Math.round(project.width - l.width - 48) };
        if (mode === 'top') return { ...l, y: 48 };
        if (mode === 'centerY') return { ...l, y: Math.round((project.height - l.height) / 2) };
        if (mode === 'bottom') return { ...l, y: Math.round(project.height - l.height - 48) };
        return l;
      });
    }, true);
  };

  if (!selected.length) {
    return (
      <div style={{ padding: 14 }}>
        <div className="cs-alert cs-alert-info">
          点击画布中的任意文字、图片或图形即可编辑其详细属性；双击文字可直接输入修改。
        </div>
        <div style={{ marginTop: 16 }}>
          <div className="cs-label" style={{ marginBottom: 6 }}>
            当前画布逻辑尺寸
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            {project.width} × {project.height} px
          </div>
          <div className="cs-muted" style={{ marginTop: 4 }}>
            共 {project.layers.length} 个独立可编辑图层。导出时将按真实逻辑尺寸重新渲染。
          </div>
        </div>
      </div>
    );
  }

  if (!layer) {
    return (
      <div style={{ padding: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>已同时选中 {selected.length} 个图层</div>
        <div className="cs-label" style={{ marginBottom: 6 }}>
          对齐与等间距排列
        </div>
        <div className="cs-row-wrap">
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('left')}>左对齐</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('centerX')}>水平居中</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('right')}>右对齐</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('top')}>顶对齐</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('centerY')}>垂直居中</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('bottom')}>底对齐</button>
          <button
            className="cs-btn cs-btn-soft cs-btn-sm"
            disabled={selected.length < 3}
            onClick={() => alignSelected('distH')}
          >
            <AlignHorizontalSpaceAround size={13} /> 水平等距
          </button>
          <button
            className="cs-btn cs-btn-soft cs-btn-sm"
            disabled={selected.length < 3}
            onClick={() => alignSelected('distV')}
          >
            <AlignVerticalSpaceAround size={13} /> 垂直等距
          </button>
        </div>
      </div>
    );
  }

  const allFonts = [
    ...SYSTEM_FONTS,
    ...customFonts.map((f) => ({ label: `本地导入：${f.name}`, value: `"${f.family}", sans-serif` })),
  ];

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Common Align & Geometry */}
      <div>
        <div className="cs-label" style={{ marginBottom: 6 }}>
          对齐画布
        </div>
        <div className="cs-row-wrap" style={{ gap: 4 }}>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('centerX')} title="水平居中">
            <AlignHorizontalJustifyCenter size={14} /> 水平居中
          </button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('centerY')} title="垂直居中">
            <AlignVerticalJustifyCenter size={14} /> 垂直居中
          </button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('left')}>靠左</button>
          <button className="cs-btn cs-btn-sm" onClick={() => alignSelected('right')}>靠右</button>
        </div>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">X 坐标</span>
          <input
            type="number"
            className="cs-input"
            value={Math.round(layer.x)}
            onChange={(e) => patchLayer(layer.id, (l) => ({ ...l, x: Number(e.target.value) || 0 }))}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">Y 坐标</span>
          <input
            type="number"
            className="cs-input"
            value={Math.round(layer.y)}
            onChange={(e) => patchLayer(layer.id, (l) => ({ ...l, y: Number(e.target.value) || 0 }))}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">宽度</span>
          <input
            type="number"
            className="cs-input"
            value={Math.round(layer.width)}
            onChange={(e) =>
              patchLayer(layer.id, (l) => ({ ...l, width: Math.max(16, Number(e.target.value) || 16) }))
            }
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">高度</span>
          <input
            type="number"
            className="cs-input"
            value={Math.round(layer.height)}
            onChange={(e) =>
              patchLayer(layer.id, (l) => ({ ...l, height: Math.max(16, Number(e.target.value) || 16) }))
            }
          />
        </label>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">
            旋转 <span>{layer.rotation}°</span>
          </span>
          <input
            type="range"
            min={-180}
            max={180}
            className="cs-range"
            value={layer.rotation}
            onChange={(e) => patchLayer(layer.id, (l) => ({ ...l, rotation: Number(e.target.value) }), false)}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">
            不透明度 <span>{Math.round(layer.opacity * 100)}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            className="cs-range"
            value={Math.round(layer.opacity * 100)}
            onChange={(e) =>
              patchLayer(layer.id, (l) => ({ ...l, opacity: Number(e.target.value) / 100 }), false)
            }
          />
        </label>
      </div>

      {/* TEXT LAYER CONTROLS */}
      {layer.type === 'text' && (
        <TextInspector
          layer={layer}
          allFonts={allFonts}
          onImportFont={onImportFont}
          onChange={(updater, rec) =>
            patchLayer(layer.id, (l) => (l.type === 'text' ? updater(l) : l), rec)
          }
        />
      )}

      {/* IMAGE LAYER CONTROLS */}
      {layer.type === 'image' && (
        <ImageInspector
          layer={layer}
          onChange={(updater, rec) =>
            patchLayer(layer.id, (l) => (l.type === 'image' ? updater(l) : l), rec)
          }
        />
      )}

      {/* SHAPE LAYER CONTROLS */}
      {layer.type === 'shape' && (
        <ShapeInspector
          layer={layer}
          onChange={(updater, rec) =>
            patchLayer(layer.id, (l) => (l.type === 'shape' ? updater(l) : l), rec)
          }
        />
      )}
    </div>
  );
};

const TextInspector: React.FC<{
  layer: TextLayer;
  allFonts: Array<{ label: string; value: string }>;
  onImportFont: (file: File) => void;
  onChange: (updater: (l: TextLayer) => TextLayer, record?: boolean) => void;
}> = ({ layer, allFonts, onImportFont, onChange }) => {
  const s = layer.style;
  const setStyle = (patch: Partial<TextLayer['style']>, rec = true) =>
    onChange((l) => ({ ...l, style: { ...l.style, ...patch } }), rec);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--cs-border)', paddingTop: 12 }}>
      <label className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">文字内容（支持换行）</span>
        <textarea
          className="cs-textarea"
          value={layer.content}
          onChange={(e) => onChange((l) => ({ ...l, content: e.target.value }))}
        />
      </label>

      <div className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">
          字体选择
          <label style={{ color: 'var(--cs-primary)', cursor: 'pointer', fontSize: 11 }}>
            + 导入本地字体
            <input
              type="file"
              accept=".ttf,.otf,.woff,.woff2"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportFont(file);
                e.target.value = '';
              }}
            />
          </label>
        </span>
        <select
          className="cs-select"
          value={s.fontFamily}
          onChange={(e) => setStyle({ fontFamily: e.target.value })}
        >
          {allFonts.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">字号 (px)</span>
          <input
            type="number"
            className="cs-input"
            min={12}
            max={420}
            value={s.fontSize}
            onChange={(e) => setStyle({ fontSize: Math.max(12, Number(e.target.value) || 24) })}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">字重</span>
          <select
            className="cs-select"
            value={s.fontWeight}
            onChange={(e) => setStyle({ fontWeight: Number(e.target.value) })}
          >
            <option value={400}>常规 (400)</option>
            <option value={500}>中等 (500)</option>
            <option value={600}>半粗 (600)</option>
            <option value={700}>粗体 (700)</option>
            <option value={800}>特粗 (800)</option>
            <option value={900}>重黑 (900)</option>
          </select>
        </label>
      </div>

      <div className="cs-row" style={{ justifyContent: 'space-between' }}>
        <div className="cs-row" style={{ gap: 4 }}>
          <button
            className={`cs-btn cs-btn-sm ${s.align === 'left' ? 'cs-btn-soft' : ''}`}
            onClick={() => setStyle({ align: 'left' })}
            title="左对齐"
          >
            <AlignLeft size={14} />
          </button>
          <button
            className={`cs-btn cs-btn-sm ${s.align === 'center' ? 'cs-btn-soft' : ''}`}
            onClick={() => setStyle({ align: 'center' })}
            title="居中对齐"
          >
            <AlignCenter size={14} />
          </button>
          <button
            className={`cs-btn cs-btn-sm ${s.align === 'right' ? 'cs-btn-soft' : ''}`}
            onClick={() => setStyle({ align: 'right' })}
            title="右对齐"
          >
            <AlignRight size={14} />
          </button>
        </div>

        <button
          className={`cs-btn cs-btn-sm ${s.writingMode === 'vertical' ? 'cs-btn-soft' : ''}`}
          onClick={() =>
            setStyle({ writingMode: s.writingMode === 'vertical' ? 'horizontal' : 'vertical' })
          }
        >
          {s.writingMode === 'vertical' ? '竖排文字' : '横排文字'}
        </button>
      </div>

      <div className="cs-grid-2">
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">文字颜色</span>
          <div className="cs-color-row">
            <input
              type="color"
              className="cs-color-picker"
              value={s.color.startsWith('#') ? s.color : '#0F1D3A'}
              onChange={(e) => setStyle({ color: e.target.value })}
            />
            <input
              className="cs-input"
              value={s.color}
              onChange={(e) => setStyle({ color: e.target.value })}
            />
          </div>
        </div>
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">背景底色</span>
          <div className="cs-color-row">
            <input
              type="color"
              className="cs-color-picker"
              value={s.backgroundColor && s.backgroundColor.startsWith('#') ? s.backgroundColor : '#1A6BFF'}
              onChange={(e) => setStyle({ backgroundColor: e.target.value })}
            />
            <button
              className="cs-btn cs-btn-sm"
              onClick={() => setStyle({ backgroundColor: s.backgroundColor ? '' : '#1A6BFF' })}
            >
              {s.backgroundColor ? '清除' : '启用'}
            </button>
          </div>
        </div>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">行距 {s.lineHeight.toFixed(2)}</span>
          <input
            type="range"
            min={0.9}
            max={2.4}
            step={0.05}
            className="cs-range"
            value={s.lineHeight}
            onChange={(e) => setStyle({ lineHeight: Number(e.target.value) }, false)}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">字间距 {s.letterSpacing}px</span>
          <input
            type="range"
            min={-4}
            max={30}
            step={1}
            className="cs-range"
            value={s.letterSpacing}
            onChange={(e) => setStyle({ letterSpacing: Number(e.target.value) }, false)}
          />
        </label>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">描边粗细 {s.strokeWidth || 0}</span>
          <input
            type="range"
            min={0}
            max={12}
            className="cs-range"
            value={s.strokeWidth || 0}
            onChange={(e) =>
              setStyle({ strokeWidth: Number(e.target.value), strokeColor: s.strokeColor || '#0F1D3A' }, false)
            }
          />
        </label>
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">描边颜色</span>
          <input
            type="color"
            className="cs-color-picker"
            value={s.strokeColor || '#0F1D3A'}
            onChange={(e) => setStyle({ strokeColor: e.target.value })}
          />
        </div>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">阴影模糊 {s.shadowBlur || 0}</span>
          <input
            type="range"
            min={0}
            max={30}
            className="cs-range"
            value={s.shadowBlur || 0}
            onChange={(e) =>
              setStyle(
                {
                  shadowBlur: Number(e.target.value),
                  shadowColor: s.shadowColor || 'rgba(15, 29, 58, 0.35)',
                  shadowOffsetY: 4,
                },
                false,
              )
            }
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">背景圆角 {s.backgroundRadius ?? 12}</span>
          <input
            type="range"
            min={0}
            max={60}
            className="cs-range"
            value={s.backgroundRadius ?? 12}
            onChange={(e) => setStyle({ backgroundRadius: Number(e.target.value) }, false)}
          />
        </label>
      </div>

      {/* Local Highlight Keywords */}
      <div style={{ background: 'var(--cs-surface-subtle)', padding: 10, borderRadius: 8, border: '1px solid var(--cs-border)' }}>
        <div className="cs-label" style={{ marginBottom: 6 }}>
          局部重点词高亮（用逗号分隔）
        </div>
        <input
          className="cs-input"
          placeholder="例如：90%, 3个技巧"
          value={(s.highlightKeywords || []).join(', ')}
          onChange={(e) =>
            setStyle({
              highlightKeywords: e.target.value
                .split(/[,，]+/)
                .map((x) => x.trim())
                .filter(Boolean),
              highlightColor: s.highlightColor || '#1A6BFF',
            })
          }
        />
        <div className="cs-row-wrap" style={{ marginTop: 8 }}>
          <label className="cs-row" style={{ fontSize: 12 }}>
            重点词色
            <input
              type="color"
              className="cs-color-picker"
              style={{ width: 26, height: 26 }}
              value={s.highlightColor || '#1A6BFF'}
              onChange={(e) => setStyle({ highlightColor: e.target.value })}
            />
          </label>
          <label className="cs-row" style={{ fontSize: 12 }}>
            荧光底色
            <input
              type="color"
              className="cs-color-picker"
              style={{ width: 26, height: 26 }}
              value={s.highlightBgColor || '#93C5FD'}
              onChange={(e) => setStyle({ highlightBgColor: e.target.value })}
            />
          </label>
          {s.highlightBgColor && (
            <button className="cs-btn cs-btn-sm" onClick={() => setStyle({ highlightBgColor: '' })}>
              清底色
            </button>
          )}
          <label className="cs-row" style={{ fontSize: 12 }}>
            <input
              type="checkbox"
              checked={Boolean(s.highlightBold)}
              onChange={(e) => setStyle({ highlightBold: e.target.checked })}
            />
            局部加粗
          </label>
        </div>
      </div>

      <label className="cs-row" style={{ fontSize: 12 }}>
        <input
          type="checkbox"
          checked={s.autoShrink !== false}
          onChange={(e) => setStyle({ autoShrink: e.target.checked })}
        />
        标题过长时自动缩小字号适应文字框
      </label>
    </div>
  );
};

const ImageInspector: React.FC<{
  layer: ImageLayer;
  onChange: (updater: (l: ImageLayer) => ImageLayer, record?: boolean) => void;
}> = ({ layer, onChange }) => {
  const s = layer.style;
  const setStyle = (patch: Partial<ImageLayer['style']>, rec = true) =>
    onChange((l) => ({ ...l, style: { ...l.style, ...patch } }), rec);
  const setFilter = (patch: Partial<ImageLayer['style']['filters']>) =>
    onChange((l) => ({ ...l, style: { ...l.style, filters: { ...l.style.filters, ...patch } } }), false);

  const handleReplace = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    onChange((l) => ({ ...l, src: dataUrl }), true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--cs-border)', paddingTop: 12 }}>
      <label className="cs-btn cs-btn-primary" style={{ width: '100%' }}>
        <Upload size={15} /> {layer.src ? '替换图片素材' : '上传本地图片'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleReplace(f);
            e.target.value = '';
          }}
        />
      </label>

      <div className="cs-row">
        <button
          className={`cs-btn cs-btn-sm ${s.flipX ? 'cs-btn-soft' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setStyle({ flipX: !s.flipX })}
        >
          <FlipHorizontal2 size={14} /> 水平翻转
        </button>
        <button
          className={`cs-btn cs-btn-sm ${s.flipY ? 'cs-btn-soft' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setStyle({ flipY: !s.flipY })}
        >
          <FlipVertical2 size={14} /> 垂直翻转
        </button>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">填充模式</span>
          <select
            className="cs-select"
            value={s.fitMode}
            onChange={(e) => setStyle({ fitMode: e.target.value as ImageLayer['style']['fitMode'] })}
          >
            <option value="cover">等比覆盖</option>
            <option value="contain">等比完整显示</option>
            <option value="stretch">拉伸填充</option>
            <option value="custom">自定义裁剪焦点</option>
          </select>
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">裁剪形状</span>
          <select
            className="cs-select"
            value={s.cropShape}
            onChange={(e) => setStyle({ cropShape: e.target.value as ImageLayer['style']['cropShape'] })}
          >
            <option value="rect">直角矩形</option>
            <option value="rounded">圆角矩形</option>
            <option value="circle">圆形裁剪</option>
          </select>
        </label>
      </div>

      <label className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">圆角大小 {s.borderRadius}px</span>
        <input
          type="range"
          min={0}
          max={160}
          className="cs-range"
          value={s.borderRadius}
          onChange={(e) => setStyle({ borderRadius: Number(e.target.value), cropShape: 'rounded' }, false)}
        />
      </label>

      <label className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">局部放大 {Math.round(s.zoom * 100)}%</span>
        <input
          type="range"
          min={100}
          max={300}
          className="cs-range"
          value={Math.round(s.zoom * 100)}
          onChange={(e) => setStyle({ zoom: Number(e.target.value) / 100 }, false)}
        />
      </label>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">水平裁剪点</span>
          <input
            type="range"
            min={0}
            max={100}
            className="cs-range"
            value={Math.round(s.focalX * 100)}
            onChange={(e) => setStyle({ focalX: Number(e.target.value) / 100 }, false)}
          />
        </label>
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">垂直裁剪点</span>
          <input
            type="range"
            min={0}
            max={100}
            className="cs-range"
            value={Math.round(s.focalY * 100)}
            onChange={(e) => setStyle({ focalY: Number(e.target.value) / 100 }, false)}
          />
        </label>
      </div>

      <div className="cs-grid-2">
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">边框宽度 {s.borderWidth || 0}</span>
          <input
            type="range"
            min={0}
            max={20}
            className="cs-range"
            value={s.borderWidth || 0}
            onChange={(e) =>
              setStyle({ borderWidth: Number(e.target.value), borderColor: s.borderColor || '#1A6BFF' }, false)
            }
          />
        </label>
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">边框颜色</span>
          <input
            type="color"
            className="cs-color-picker"
            value={s.borderColor || '#1A6BFF'}
            onChange={(e) => setStyle({ borderColor: e.target.value })}
          />
        </div>
      </div>

      <label className="cs-row" style={{ fontSize: 12 }}>
        <input
          type="checkbox"
          checked={s.lockAspectRatio}
          onChange={(e) => setStyle({ lockAspectRatio: e.target.checked })}
        />
        角点缩放时锁定图片比例
      </label>

      {/* Filters */}
      <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 10 }}>
        <div className="cs-label" style={{ marginBottom: 8 }}>图片调色与滤镜</div>
        <label className="cs-field" style={{ marginBottom: 6 }}>
          <span className="cs-label">亮度 {s.filters.brightness}</span>
          <input type="range" min={-60} max={60} className="cs-range" value={s.filters.brightness} onChange={(e) => setFilter({ brightness: Number(e.target.value) })} />
        </label>
        <label className="cs-field" style={{ marginBottom: 6 }}>
          <span className="cs-label">对比度 {s.filters.contrast}</span>
          <input type="range" min={-60} max={60} className="cs-range" value={s.filters.contrast} onChange={(e) => setFilter({ contrast: Number(e.target.value) })} />
        </label>
        <label className="cs-field" style={{ marginBottom: 6 }}>
          <span className="cs-label">饱和度 {s.filters.saturation}</span>
          <input type="range" min={-100} max={100} className="cs-range" value={s.filters.saturation} onChange={(e) => setFilter({ saturation: Number(e.target.value) })} />
        </label>
        <label className="cs-field" style={{ marginBottom: 8 }}>
          <span className="cs-label">模糊 {s.filters.blur}px</span>
          <input type="range" min={0} max={16} className="cs-range" value={s.filters.blur} onChange={(e) => setFilter({ blur: Number(e.target.value) })} />
        </label>
        <div className="cs-row">
          <label className="cs-row" style={{ fontSize: 12 }}>
            <input type="checkbox" checked={s.filters.grayscale} onChange={(e) => setFilter({ grayscale: e.target.checked })} />
            灰度
          </label>
          <label className="cs-row" style={{ fontSize: 12 }}>
            <input type="checkbox" checked={s.filters.blackAndWhite} onChange={(e) => setFilter({ blackAndWhite: e.target.checked })} />
            高对比黑白
          </label>
        </div>
      </div>
    </div>
  );
};

const ShapeInspector: React.FC<{
  layer: ShapeLayer;
  onChange: (updater: (l: ShapeLayer) => ShapeLayer, record?: boolean) => void;
}> = ({ layer, onChange }) => {
  const s = layer.style;
  const setStyle = (patch: Partial<ShapeLayer['style']>, rec = true) =>
    onChange((l) => ({ ...l, style: { ...l.style, ...patch } }), rec);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--cs-border)', paddingTop: 12 }}>
      <div className="cs-grid-2">
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">填充颜色</span>
          <div className="cs-color-row">
            <input
              type="color"
              className="cs-color-picker"
              value={s.fill.startsWith('#') ? s.fill : '#1A6BFF'}
              onChange={(e) => setStyle({ fill: e.target.value })}
            />
            <button
              className="cs-btn cs-btn-sm"
              onClick={() => setStyle({ fill: s.fill === 'transparent' ? '#1A6BFF' : 'transparent' })}
            >
              {s.fill === 'transparent' ? '实色' : '透明'}
            </button>
          </div>
        </div>
        <div className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">描边颜色</span>
          <input
            type="color"
            className="cs-color-picker"
            value={s.strokeColor || '#0F1D3A'}
            onChange={(e) => setStyle({ strokeColor: e.target.value, strokeWidth: s.strokeWidth || 4 })}
          />
        </div>
      </div>

      <label className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">描边粗细 {s.strokeWidth || 0}px</span>
        <input
          type="range"
          min={0}
          max={24}
          className="cs-range"
          value={s.strokeWidth || 0}
          onChange={(e) => setStyle({ strokeWidth: Number(e.target.value) }, false)}
        />
      </label>

      <label className="cs-field" style={{ marginBottom: 0 }}>
        <span className="cs-label">圆角 {s.borderRadius ?? 12}px</span>
        <input
          type="range"
          min={0}
          max={120}
          className="cs-range"
          value={s.borderRadius ?? 12}
          onChange={(e) => setStyle({ borderRadius: Number(e.target.value) }, false)}
        />
      </label>

      {s.shapeKind === 'numberBadge' && (
        <label className="cs-field" style={{ marginBottom: 0 }}>
          <span className="cs-label">编号文字</span>
          <input
            className="cs-input"
            value={s.badgeText || '01'}
            onChange={(e) => setStyle({ badgeText: e.target.value })}
          />
        </label>
      )}
    </div>
  );
};
