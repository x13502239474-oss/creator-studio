import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  FileEdit,
  Maximize,
  Palette,
  Play,
  RefreshCw,
  Square,
  Stamp,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BatchImageItem,
  BatchToolTab,
  ColorGradingConfig,
  ConvertConfig,
  RenameConfig,
  ResizeConfig,
  WatermarkConfig,
  WatermarkPosition,
  WatermarkPreset,
} from '../types/batch';
import type { BrandProfile } from '../types/brand';
import { SYSTEM_FONTS } from '../editor/presets/platforms';
import { createZipBlob, downloadBlob, getExtFromMime, getImageDimensions, loadImage, readFileAsDataUrl } from '../utils/file';
import { clamp, formatBytes, uid } from '../utils/id';
import { runBatchQueue } from '../batch/queueRunner';
import { drawWatermarkOnCanvas, processImageWatermark } from '../batch/watermark/watermarkEngine';
import { computeBatchRename } from '../batch/rename/renameEngine';
import { processImageResize } from '../batch/resize/resizeEngine';
import { COLOR_PRESETS, applyColorGradingToContext, processImageColorGrading } from '../batch/color/colorEngine';
import { processImageConvert } from '../batch/convert/convertEngine';

interface BatchToolboxPageProps {
  incomingFiles?: File[];
  onConsumeIncomingFiles?: () => void;
  brands: BrandProfile[];
  watermarkPresets: WatermarkPreset[];
  onSaveWatermarkPreset: (preset: WatermarkPreset) => Promise<void>;
  onDeleteWatermarkPreset: (id: string) => Promise<void>;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const BatchToolboxPage: React.FC<BatchToolboxPageProps> = ({
  incomingFiles,
  onConsumeIncomingFiles,
  brands,
  watermarkPresets,
  onSaveWatermarkPreset,
  onDeleteWatermarkPreset,
  onNotify,
}) => {
  const [tab, setTab] = useState<BatchToolTab>('watermark');
  const [items, setItems] = useState<BatchImageItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [dragRowId, setDragRowId] = useState<string | null>(null);

  // Progress & abort controller
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, success: 0, failed: 0 });
  const abortRef = useRef<AbortController | null>(null);

  // Watermark config
  const [wm, setWm] = useState<WatermarkConfig>({
    type: 'combo',
    text: brands[0]?.defaultWatermarkText || '自媒体视觉工坊',
    subText: brands[0]?.wechatId ? `微信：${brands[0].wechatId}  电话：${brands[0].phone || ''}` : '官方正品 · 禁止盗图',
    logoDataUrl: brands[0]?.logoDataUrl || '',
    fontFamily: SYSTEM_FONTS[0].value,
    fontSize: 38,
    color: '#FFFFFF',
    opacity: 0.72,
    rotation: 0,
    logoScale: 0.08,
    margin: 36,
    position: 'bottom-right',
    customX: 0.8,
    customY: 0.88,
    tileGapX: 160,
    tileGapY: 140,
    tileStagger: true,
    textShadow: true,
    outputFormat: 'keep',
    quality: 0.92,
  });
  const [presetName, setPresetName] = useState('');

  // Rename config
  const [renameCfg, setRenameCfg] = useState<RenameConfig>({
    mode: 'unified',
    prefix: '品牌_',
    suffix: '_精修',
    baseName: '产品图片',
    brandName: brands[0]?.name || '我的品牌',
    productCode: 'CS118',
    startIndex: 1,
    digits: 3,
    findText: '',
    replaceText: '',
    removeChars: '',
    preserveExtension: true,
  });

  // Resize config
  const [resizeCfg, setResizeCfg] = useState<ResizeConfig>({
    mode: 'by-width',
    width: 1080,
    height: 1080,
    percent: 80,
    edgeLimit: 1600,
    fixedStrategy: 'contain',
    padColor: '#FFFFFF',
    outputFormat: 'keep',
    quality: 0.92,
  });

  // Color grading config
  const [colorCfg, setColorCfg] = useState<ColorGradingConfig>({
    preset: 'natural',
    brightness: 6,
    contrast: 10,
    saturation: 12,
    warmth: 4,
    tint: 0,
    clarity: 18,
    grayscale: false,
    blackAndWhite: false,
    vintage: false,
    outputFormat: 'keep',
    quality: 0.92,
  });
  const [compareSplit, setCompareSplit] = useState(50);

  // Convert config
  const [convertCfg, setConvertCfg] = useState<ConvertConfig>({
    targetFormat: 'webp',
    quality: 0.9,
    jpgBgColor: '#FFFFFF',
  });

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingWmRef = useRef(false);

  const addFiles = async (fileList: File[] | FileList | null) => {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const added: BatchImageItem[] = [];
    for (const file of files) {
      try {
        const meta = await getImageDimensions(file);
        added.push({
          id: uid('img'),
          file,
          name: file.name,
          previewUrl: meta.previewUrl,
          width: meta.width,
          height: meta.height,
          size: file.size,
          status: 'pending',
        });
      } catch {
        onNotify(`无法解析图片：${file.name}`, 'error');
      }
    }
    if (added.length) {
      setItems((prev) => {
        const next = [...prev, ...added];
        if (!selectedItemId && next[0]) setSelectedItemId(next[0].id);
        return next;
      });
    }
  };

  useEffect(() => {
    if (incomingFiles && incomingFiles.length > 0) {
      addFiles(incomingFiles);
      onConsumeIncomingFiles?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingFiles]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      items.forEach((it) => {
        URL.revokeObjectURL(it.previewUrl);
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) || items[0] || null,
    [items, selectedItemId],
  );

  // Live preview rendering for Watermark and Color Grading
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeItem) return;
    if (tab !== 'watermark' && tab !== 'color') return;

    let cancelled = false;
    loadImage(activeItem.previewUrl)
      .then(async (img) => {
        if (cancelled) return;
        const maxSide = 720;
        const ratio = Math.min(maxSide / img.naturalWidth, maxSide / img.naturalHeight, 1);
        const w = Math.max(1, Math.round(img.naturalWidth * ratio));
        const h = Math.max(1, Math.round(img.naturalHeight * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        if (tab === 'watermark') {
          ctx.drawImage(img, 0, 0, w, h);
          await drawWatermarkOnCanvas(ctx, w, h, wm);
        } else if (tab === 'color') {
          // Draw graded image first
          ctx.drawImage(img, 0, 0, w, h);
          applyColorGradingToContext(ctx, w, h, colorCfg);
          // Overlay original left side for before/after comparison slider
          const splitX = Math.round((compareSplit / 100) * w);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, h);
          ctx.clip();
          ctx.drawImage(img, 0, 0, w, h);
          ctx.restore();
          // Divider line & labels
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(splitX - 1, 0, 2, h);
          ctx.fillStyle = 'rgba(15, 29, 58, 0.72)';
          ctx.fillRect(10, 10, 62, 26);
          ctx.fillRect(w - 86, 10, 76, 26);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 13px "PingFang SC", sans-serif';
          ctx.fillText('原图', 26, 27);
          ctx.fillText('调色后', w - 68, 27);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [activeItem, tab, wm, colorCfg, compareSplit]);

  const renamePreviewRows = useMemo(
    () => computeBatchRename(items.map((i) => ({ id: i.id, name: i.name })), renameCfg),
    [items, renameCfg],
  );

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((it) => {
      URL.revokeObjectURL(it.previewUrl);
      if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    });
    setItems([]);
    setSelectedItemId(null);
    setProgress({ done: 0, total: 0, success: 0, failed: 0 });
  };

  const reorderRow = (targetId: string) => {
    if (!dragRowId || dragRowId === targetId) return;
    setItems((prev) => {
      const list = [...prev];
      const from = list.findIndex((i) => i.id === dragRowId);
      const to = list.findIndex((i) => i.id === targetId);
      if (from < 0 || to < 0) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return list;
    });
    setDragRowId(null);
  };

  const runBatchProcess = async () => {
    if (!items.length) {
      onNotify('请先导入需要处理的图片', 'error');
      return;
    }

    if (tab === 'rename') {
      // Pure rename + package ZIP directly without re-encoding pixels
      const rows = computeBatchRename(items.map((i) => ({ id: i.id, name: i.name })), renameCfg);
      const map = new Map(rows.map((r) => [r.id, r.newName]));
      setItems((prev) =>
        prev.map((it) => ({
          ...it,
          status: 'done',
          outputBlob: it.file,
          outputName: map.get(it.id) || it.name,
          outputWidth: it.width,
          outputHeight: it.height,
          outputSize: it.size,
        })),
      );
      setProgress({ done: items.length, total: items.length, success: items.length, failed: 0 });
      onNotify(`已完成 ${items.length} 张图片的批量重命名（无重名冲突），可点击打包下载 ZIP`, 'success');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({ done: 0, total: items.length, success: 0, failed: 0 });

    const snapshot = [...items];
    const summary = await runBatchQueue({
      items: snapshot,
      concurrency: 2,
      signal: controller.signal,
      onItemStart: (item) => {
        setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, status: 'processing', errorMessage: undefined } : it)));
      },
      worker: async (item) => {
        const stem = item.name.replace(/\.[^.]+$/, '');
        if (tab === 'watermark') {
          const res = await processImageWatermark(item.file, wm);
          return { ...res, outName: `${stem}_水印.${getExtFromMime(res.mime)}` };
        }
        if (tab === 'resize') {
          const res = await processImageResize(item.file, resizeCfg);
          return { ...res, outName: `${stem}_${res.width}x${res.height}.${getExtFromMime(res.mime)}` };
        }
        if (tab === 'color') {
          const res = await processImageColorGrading(item.file, colorCfg);
          return { ...res, outName: `${stem}_调色.${getExtFromMime(res.mime)}` };
        }
        const res = await processImageConvert(item.file, convertCfg);
        return { ...res, outName: `${stem}.${res.ext}` };
      },
      onItemSuccess: (item, res) => {
        setItems((prev) =>
          prev.map((it) => {
            if (it.id !== item.id) return it;
            if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
            return {
              ...it,
              status: 'done',
              outputBlob: res.blob,
              outputUrl: URL.createObjectURL(res.blob),
              outputName: res.outName,
              outputWidth: res.width,
              outputHeight: res.height,
              outputSize: res.blob.size,
            };
          }),
        );
      },
      onItemError: (item, err) => {
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'error', errorMessage: err.message } : it)),
        );
      },
      onProgress: (done, total, success, failed) => {
        setProgress({ done, total, success, failed });
      },
    });

    setRunning(false);
    abortRef.current = null;
    if (summary.cancelled) {
      onNotify(`已取消任务（已完成 ${summary.success} 张）`, 'info');
    } else {
      onNotify(`批量处理完成：成功 ${summary.success} 张，失败 ${summary.failed} 张`, summary.failed ? 'error' : 'success');
    }
  };

  const downloadAllZip = async () => {
    const doneItems = items.filter((i) => i.status === 'done' && i.outputBlob);
    if (!doneItems.length) {
      onNotify('请先执行批量处理后再打包下载', 'error');
      return;
    }
    const entries = doneItems.map((it) => ({
      name: it.outputName || it.name,
      blob: it.outputBlob!,
    }));
    const zip = await createZipBlob(entries);
    const labelMap: Record<BatchToolTab, string> = {
      watermark: '批量水印',
      rename: '批量重命名',
      resize: '批量改尺寸',
      color: '批量调色',
      convert: '批量格式转换',
    };
    downloadBlob(zip, `${labelMap[tab]}_${doneItems.length}张.zip`);
    onNotify(`已打包下载 ${doneItems.length} 张处理结果`, 'success');
  };

  const applyBrandToWatermark = (brand: BrandProfile) => {
    const contactParts = [
      brand.wechatId ? `微信：${brand.wechatId}` : '',
      brand.phone ? `电话：${brand.phone}` : '',
    ].filter(Boolean);
    setWm((prev) => ({
      ...prev,
      type: brand.logoDataUrl ? 'combo' : 'text',
      text: brand.defaultWatermarkText || brand.name,
      subText: contactParts.join('  '),
      logoDataUrl: brand.logoDataUrl || prev.logoDataUrl,
      opacity: brand.defaultWatermarkOpacity ?? 0.72,
      position: brand.defaultWatermarkPosition || 'bottom-right',
    }));
    onNotify(`已加载品牌水印配置：${brand.name}`, 'success');
  };

  const handlePreviewCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tab !== 'watermark' || wm.position !== 'custom') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = clamp((e.clientX - rect.left) / rect.width, 0.05, 0.95);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0.05, 0.95);
    setWm((prev) => ({ ...prev, customX: nx, customY: ny }));
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>批量图片处理工具箱</h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              支持一次导入几十至上百张图片，纯浏览器本地队列并发处理，单张失败不影响整批。
            </div>
          </div>

          <div className="cs-row-wrap">
            <label className="cs-btn cs-btn-primary">
              <Upload size={15} /> 添加图片（支持多选）
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <button className="cs-btn cs-btn-soft" disabled={!items.some((i) => i.status === 'done')} onClick={downloadAllZip}>
              <Download size={15} /> 打包下载 ZIP
            </button>
            <button className="cs-btn cs-btn-danger" disabled={!items.length || running} onClick={clearAll}>
              <Trash2 size={15} /> 清空队列
            </button>
          </div>
        </div>

        {/* 5 Sub-Tool Tabs */}
        <div className="cs-tabs">
          <button className={`cs-tab-btn ${tab === 'watermark' ? 'active' : ''}`} onClick={() => setTab('watermark')}>
            <Stamp size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            批量品牌水印
          </button>
          <button className={`cs-tab-btn ${tab === 'rename' ? 'active' : ''}`} onClick={() => setTab('rename')}>
            <FileEdit size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            批量重命名
          </button>
          <button className={`cs-tab-btn ${tab === 'resize' ? 'active' : ''}`} onClick={() => setTab('resize')}>
            <Maximize size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            批量修改尺寸
          </button>
          <button className={`cs-tab-btn ${tab === 'color' ? 'active' : ''}`} onClick={() => setTab('color')}>
            <Palette size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            批量调色预设
          </button>
          <button className={`cs-tab-btn ${tab === 'convert' ? 'active' : ''}`} onClick={() => setTab('convert')}>
            <RefreshCw size={14} style={{ marginRight: 5, verticalAlign: -2 }} />
            批量格式转换
          </button>
        </div>

        <div className="cs-tool-layout">
          {/* LEFT: Settings Panel */}
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tab === 'watermark' && (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>批量品牌水印设置</div>

                {/* One-click Brand Kit Loader */}
                {brands.length > 0 && (
                  <div style={{ background: 'var(--cs-primary-soft)', padding: 10, borderRadius: 8 }}>
                    <div className="cs-label" style={{ marginBottom: 6, color: 'var(--cs-primary)' }}>
                      一键调用品牌素材库（含 Logo / 微信 / 电话）
                    </div>
                    <div className="cs-row-wrap" style={{ gap: 6 }}>
                      {brands.map((b) => (
                        <button key={b.id} className="cs-btn cs-btn-sm" onClick={() => applyBrandToWatermark(b)}>
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">水印类型</span>
                  <div className="cs-row">
                    {([
                      { id: 'text', label: '纯文字' },
                      { id: 'logo', label: 'Logo 图片' },
                      { id: 'combo', label: 'Logo + 文字组合' },
                    ] as const).map((t) => (
                      <button
                        key={t.id}
                        className={`cs-btn cs-btn-sm ${wm.type === t.id ? 'cs-btn-primary' : ''}`}
                        style={{ flex: 1 }}
                        onClick={() => setWm((p) => ({ ...p, type: t.id }))}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(wm.type === 'text' || wm.type === 'combo') && (
                  <>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">主水印文字（品牌名 / 账号名）</span>
                      <input className="cs-input" value={wm.text} onChange={(e) => setWm((p) => ({ ...p, text: e.target.value }))} />
                    </label>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">副行文字（微信号 / 联系电话，可选）</span>
                      <input className="cs-input" value={wm.subText || ''} onChange={(e) => setWm((p) => ({ ...p, subText: e.target.value }))} placeholder="如：微信：Brand888  电话：138xxxx" />
                    </label>
                    <div className="cs-grid-2">
                      <label className="cs-field" style={{ marginBottom: 0 }}>
                        <span className="cs-label">字号 {wm.fontSize}px</span>
                        <input type="range" min={14} max={96} className="cs-range" value={wm.fontSize} onChange={(e) => setWm((p) => ({ ...p, fontSize: Number(e.target.value) }))} />
                      </label>
                      <div className="cs-field" style={{ marginBottom: 0 }}>
                        <span className="cs-label">文字颜色</span>
                        <div className="cs-color-row">
                          <input type="color" className="cs-color-picker" value={wm.color} onChange={(e) => setWm((p) => ({ ...p, color: e.target.value }))} />
                          <input className="cs-input" value={wm.color} onChange={(e) => setWm((p) => ({ ...p, color: e.target.value }))} />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {(wm.type === 'logo' || wm.type === 'combo') && (
                  <div className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">品牌 Logo 图片（推荐透明 PNG）</span>
                    <div className="cs-row">
                      <label className="cs-btn cs-btn-sm" style={{ flex: 1 }}>
                        <Upload size={13} /> {wm.logoDataUrl ? '更换 Logo' : '上传 Logo'}
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const url = await readFileAsDataUrl(f);
                              setWm((p) => ({ ...p, logoDataUrl: url }));
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {wm.logoDataUrl && (
                        <img src={wm.logoDataUrl} alt="logo" style={{ width: 34, height: 34, objectFit: 'contain', border: '1px solid var(--cs-border)', borderRadius: 4 }} />
                      )}
                    </div>
                    <label className="cs-field" style={{ marginTop: 8, marginBottom: 0 }}>
                      <span className="cs-label">Logo 大小比例 {Math.round(wm.logoScale * 100)}%</span>
                      <input type="range" min={4} max={30} className="cs-range" value={Math.round(wm.logoScale * 100)} onChange={(e) => setWm((p) => ({ ...p, logoScale: Number(e.target.value) / 100 }))} />
                    </label>
                  </div>
                )}

                <div className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">水印位置</span>
                  <div className="cs-grid-3" style={{ gap: 5 }}>
                    {([
                      { id: 'top-left', label: '左上' },
                      { id: 'top-right', label: '右上' },
                      { id: 'center', label: '居中' },
                      { id: 'bottom-left', label: '左下' },
                      { id: 'bottom-right', label: '右下' },
                      { id: 'custom', label: '自由拖动' },
                      { id: 'tile', label: '全图平铺' },
                    ] as Array<{ id: WatermarkPosition; label: string }>).map((pos) => (
                      <button
                        key={pos.id}
                        className={`cs-btn cs-btn-sm ${wm.position === pos.id ? 'cs-btn-primary' : ''}`}
                        onClick={() =>
                          setWm((p) => ({
                            ...p,
                            position: pos.id,
                            rotation: pos.id === 'tile' && p.rotation === 0 ? -24 : p.rotation,
                          }))
                        }
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                  {wm.position === 'custom' && (
                    <div className="cs-muted" style={{ marginTop: 4 }}>
                      提示：直接在右侧实时预览图上点击或拖动即可精确定位水印。
                    </div>
                  )}
                </div>

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">透明度 {Math.round(wm.opacity * 100)}%</span>
                    <input type="range" min={8} max={100} className="cs-range" value={Math.round(wm.opacity * 100)} onChange={(e) => setWm((p) => ({ ...p, opacity: Number(e.target.value) / 100 }))} />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">旋转角度 {wm.rotation}°</span>
                    <input type="range" min={-90} max={90} className="cs-range" value={wm.rotation} onChange={(e) => setWm((p) => ({ ...p, rotation: Number(e.target.value) }))} />
                  </label>
                </div>

                {wm.position === 'tile' ? (
                  <div style={{ background: 'var(--cs-surface-subtle)', padding: 10, borderRadius: 8 }}>
                    <div className="cs-grid-2">
                      <label className="cs-field" style={{ marginBottom: 0 }}>
                        <span className="cs-label">横向间距 {wm.tileGapX}</span>
                        <input type="range" min={40} max={420} className="cs-range" value={wm.tileGapX} onChange={(e) => setWm((p) => ({ ...p, tileGapX: Number(e.target.value) }))} />
                      </label>
                      <label className="cs-field" style={{ marginBottom: 0 }}>
                        <span className="cs-label">纵向间距 {wm.tileGapY}</span>
                        <input type="range" min={40} max={420} className="cs-range" value={wm.tileGapY} onChange={(e) => setWm((p) => ({ ...p, tileGapY: Number(e.target.value) }))} />
                      </label>
                    </div>
                    <label className="cs-row" style={{ fontSize: 12, marginTop: 6 }}>
                      <input type="checkbox" checked={wm.tileStagger} onChange={(e) => setWm((p) => ({ ...p, tileStagger: e.target.checked }))} />
                      奇偶行错位排列（更防裁切盗图）
                    </label>
                  </div>
                ) : (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">边缘留白 {wm.margin}px</span>
                    <input type="range" min={8} max={140} className="cs-range" value={wm.margin} onChange={(e) => setWm((p) => ({ ...p, margin: Number(e.target.value) }))} />
                  </label>
                )}

                <label className="cs-row" style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={wm.textShadow} onChange={(e) => setWm((p) => ({ ...p, textShadow: e.target.checked }))} />
                  添加浅色投影（确保浅底图上文字依然清晰可读）
                </label>

                {/* Save / Load Watermark Presets */}
                <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 10 }}>
                  <div className="cs-label" style={{ marginBottom: 6 }}>保存常用品牌水印方案</div>
                  <div className="cs-row">
                    <input className="cs-input" placeholder="如：门窗厂右下角水印" value={presetName} onChange={(e) => setPresetName(e.target.value)} />
                    <button
                      className="cs-btn cs-btn-soft cs-btn-sm"
                      onClick={async () => {
                        const name = presetName.trim() || `${wm.text || '水印方案'}_${new Date().toLocaleDateString()}`;
                        await onSaveWatermarkPreset({
                          id: uid('wmp'),
                          name,
                          config: JSON.parse(JSON.stringify(wm)),
                          createdAt: Date.now(),
                        });
                        setPresetName('');
                        onNotify(`已保存水印方案：${name}`, 'success');
                      }}
                    >
                      <BookmarkPlus size={14} /> 保存
                    </button>
                  </div>
                  {watermarkPresets.length > 0 && (
                    <div className="cs-row-wrap" style={{ marginTop: 8, gap: 6 }}>
                      {watermarkPresets.map((p) => (
                        <span key={p.id} className="cs-chip" style={{ gap: 6, padding: '4px 8px' }}>
                          <span style={{ cursor: 'pointer', color: 'var(--cs-primary)' }} onClick={() => setWm(p.config)}>
                            {p.name}
                          </span>
                          <span style={{ cursor: 'pointer', color: '#DC2626' }} onClick={() => onDeleteWatermarkPreset(p.id)}>
                            ×
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'rename' && (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>批量重命名规则</div>
                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">命名模式</span>
                  <select className="cs-select" value={renameCfg.mode} onChange={(e) => setRenameCfg((p) => ({ ...p, mode: e.target.value as RenameConfig['mode'] }))}>
                    <option value="unified">统一名称 + 序号（产品图片_001.jpg）</option>
                    <option value="prefix">原文件名 + 前缀</option>
                    <option value="suffix">原文件名 + 后缀</option>
                    <option value="date-seq">日期 + 序号（20261225_001.jpg）</option>
                    <option value="brand-code">品牌名称 + 产品编号 + 序号</option>
                  </select>
                </label>

                {renameCfg.mode === 'prefix' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">前缀文字</span>
                    <input className="cs-input" value={renameCfg.prefix} onChange={(e) => setRenameCfg((p) => ({ ...p, prefix: e.target.value }))} />
                  </label>
                )}
                {renameCfg.mode === 'suffix' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">后缀文字</span>
                    <input className="cs-input" value={renameCfg.suffix} onChange={(e) => setRenameCfg((p) => ({ ...p, suffix: e.target.value }))} />
                  </label>
                )}
                {renameCfg.mode === 'unified' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">统一基础名称</span>
                    <input className="cs-input" value={renameCfg.baseName} onChange={(e) => setRenameCfg((p) => ({ ...p, baseName: e.target.value }))} />
                  </label>
                )}
                {renameCfg.mode === 'brand-code' && (
                  <div className="cs-grid-2">
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">品牌名称</span>
                      <input className="cs-input" value={renameCfg.brandName} onChange={(e) => setRenameCfg((p) => ({ ...p, brandName: e.target.value }))} />
                    </label>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">产品编号</span>
                      <input className="cs-input" value={renameCfg.productCode} onChange={(e) => setRenameCfg((p) => ({ ...p, productCode: e.target.value }))} />
                    </label>
                  </div>
                )}

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">起始序号</span>
                    <input type="number" className="cs-input" min={0} value={renameCfg.startIndex} onChange={(e) => setRenameCfg((p) => ({ ...p, startIndex: Number(e.target.value) || 0 }))} />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">序号位数</span>
                    <input type="number" className="cs-input" min={1} max={6} value={renameCfg.digits} onChange={(e) => setRenameCfg((p) => ({ ...p, digits: Number(e.target.value) || 3 }))} />
                  </label>
                </div>

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">查找替换文本</span>
                    <input className="cs-input" placeholder="要替换的字符" value={renameCfg.findText} onChange={(e) => setRenameCfg((p) => ({ ...p, findText: e.target.value }))} />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">替换为</span>
                    <input className="cs-input" placeholder="新字符" value={renameCfg.replaceText} onChange={(e) => setRenameCfg((p) => ({ ...p, replaceText: e.target.value }))} />
                  </label>
                </div>

                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">批量删除指定字符</span>
                  <input className="cs-input" placeholder="如：空格或括号 ()" value={renameCfg.removeChars} onChange={(e) => setRenameCfg((p) => ({ ...p, removeChars: e.target.value }))} />
                </label>

                <label className="cs-row" style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={renameCfg.preserveExtension} onChange={(e) => setRenameCfg((p) => ({ ...p, preserveExtension: e.target.checked }))} />
                  保留原始文件扩展名（重名时自动加 _1 / _2 避冲突）
                </label>
              </>
            )}

            {tab === 'resize' && (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>批量修改尺寸设置</div>
                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">缩放模式（默认保护原比例不拉伸）</span>
                  <select className="cs-select" value={resizeCfg.mode} onChange={(e) => setResizeCfg((p) => ({ ...p, mode: e.target.value as ResizeConfig['mode'] }))}>
                    <option value="by-width">按宽度等比缩放</option>
                    <option value="by-height">按高度等比缩放</option>
                    <option value="fixed">固定目标宽高</option>
                    <option value="percent">按百分比等比缩放</option>
                    <option value="max-edge">最长边限制（超限才缩）</option>
                    <option value="min-edge">最短边统一</option>
                  </select>
                </label>

                {(resizeCfg.mode === 'by-width' || resizeCfg.mode === 'fixed') && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">目标宽度 (px)</span>
                    <input type="number" className="cs-input" min={16} max={8000} value={resizeCfg.width} onChange={(e) => setResizeCfg((p) => ({ ...p, width: Number(e.target.value) || 1080 }))} />
                  </label>
                )}
                {(resizeCfg.mode === 'by-height' || resizeCfg.mode === 'fixed') && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">目标高度 (px)</span>
                    <input type="number" className="cs-input" min={16} max={8000} value={resizeCfg.height} onChange={(e) => setResizeCfg((p) => ({ ...p, height: Number(e.target.value) || 1080 }))} />
                  </label>
                )}
                {resizeCfg.mode === 'percent' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">缩放百分比 {resizeCfg.percent}%</span>
                    <input type="range" min={10} max={200} className="cs-range" value={resizeCfg.percent} onChange={(e) => setResizeCfg((p) => ({ ...p, percent: Number(e.target.value) }))} />
                  </label>
                )}
                {(resizeCfg.mode === 'max-edge' || resizeCfg.mode === 'min-edge') && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">边长像素 (px)</span>
                    <input type="number" className="cs-input" min={100} max={8000} value={resizeCfg.edgeLimit} onChange={(e) => setResizeCfg((p) => ({ ...p, edgeLimit: Number(e.target.value) || 1600 }))} />
                  </label>
                )}

                {resizeCfg.mode === 'fixed' && (
                  <>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">固定尺寸适配方式</span>
                      <select className="cs-select" value={resizeCfg.fixedStrategy} onChange={(e) => setResizeCfg((p) => ({ ...p, fixedStrategy: e.target.value as ResizeConfig['fixedStrategy'] }))}>
                        <option value="contain">等比内缩（保持原比例，不留白不裁剪）</option>
                        <option value="cover">等比居中裁剪填满</option>
                        <option value="pad">等比缩放 + 背景色留白填充</option>
                        <option value="stretch">强制拉伸至目标宽高（可能变形）</option>
                      </select>
                    </label>
                    {resizeCfg.fixedStrategy === 'pad' && (
                      <div className="cs-field" style={{ marginBottom: 0 }}>
                        <span className="cs-label">留白背景色</span>
                        <div className="cs-color-row">
                          <input type="color" className="cs-color-picker" value={resizeCfg.padColor} onChange={(e) => setResizeCfg((p) => ({ ...p, padColor: e.target.value }))} />
                          <input className="cs-input" value={resizeCfg.padColor} onChange={(e) => setResizeCfg((p) => ({ ...p, padColor: e.target.value }))} />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {tab === 'color' && (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>批量统一调色（纯本地算法）</div>
                <div className="cs-row-wrap" style={{ gap: 5 }}>
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      className={`cs-btn cs-btn-sm ${colorCfg.preset === preset.id ? 'cs-btn-primary' : ''}`}
                      onClick={() => setColorCfg((p) => ({ ...p, preset: preset.id, ...preset.values }))}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {([
                  { key: 'brightness', label: '亮度', min: -60, max: 60 },
                  { key: 'contrast', label: '对比度', min: -60, max: 60 },
                  { key: 'saturation', label: '饱和度', min: -100, max: 100 },
                  { key: 'warmth', label: '色温（冷 ↔ 暖）', min: -60, max: 60 },
                  { key: 'tint', label: '色调（绿 ↔ 品红）', min: -60, max: 60 },
                  { key: 'clarity', label: '清晰度锐化', min: 0, max: 100 },
                ] as const).map((slider) => (
                  <label key={slider.key} className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">
                      {slider.label} <span>{colorCfg[slider.key]}</span>
                    </span>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      className="cs-range"
                      value={colorCfg[slider.key]}
                      onChange={(e) => setColorCfg((p) => ({ ...p, preset: 'custom', [slider.key]: Number(e.target.value) }))}
                    />
                  </label>
                ))}

                <div className="cs-row-wrap">
                  <label className="cs-row" style={{ fontSize: 12 }}>
                    <input type="checkbox" checked={colorCfg.grayscale} onChange={(e) => setColorCfg((p) => ({ ...p, grayscale: e.target.checked }))} />
                    灰度
                  </label>
                  <label className="cs-row" style={{ fontSize: 12 }}>
                    <input type="checkbox" checked={colorCfg.blackAndWhite} onChange={(e) => setColorCfg((p) => ({ ...p, blackAndWhite: e.target.checked }))} />
                    黑白高级
                  </label>
                  <label className="cs-row" style={{ fontSize: 12 }}>
                    <input type="checkbox" checked={colorCfg.vintage} onChange={(e) => setColorCfg((p) => ({ ...p, vintage: e.target.checked }))} />
                    复古胶片
                  </label>
                </div>
              </>
            )}

            {tab === 'convert' && (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>批量格式转换设置</div>
                <div className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">目标输出格式</span>
                  <div className="cs-row">
                    {([
                      { id: 'jpeg', label: 'JPG' },
                      { id: 'png', label: 'PNG（保留透明）' },
                      { id: 'webp', label: 'WebP（高压缩）' },
                    ] as const).map((fmt) => (
                      <button
                        key={fmt.id}
                        className={`cs-btn cs-btn-sm ${convertCfg.targetFormat === fmt.id ? 'cs-btn-primary' : ''}`}
                        style={{ flex: 1 }}
                        onClick={() => setConvertCfg((p) => ({ ...p, targetFormat: fmt.id }))}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {convertCfg.targetFormat !== 'png' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">输出画质 {Math.round(convertCfg.quality * 100)}%</span>
                    <input type="range" min={30} max={100} className="cs-range" value={Math.round(convertCfg.quality * 100)} onChange={(e) => setConvertCfg((p) => ({ ...p, quality: Number(e.target.value) / 100 }))} />
                  </label>
                )}

                {convertCfg.targetFormat === 'jpeg' && (
                  <div className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">透明 PNG 转 JPG 时的填充底色</span>
                    <div className="cs-color-row">
                      <input type="color" className="cs-color-picker" value={convertCfg.jpgBgColor} onChange={(e) => setConvertCfg((p) => ({ ...p, jpgBgColor: e.target.value }))} />
                      <input className="cs-input" value={convertCfg.jpgBgColor} onChange={(e) => setConvertCfg((p) => ({ ...p, jpgBgColor: e.target.value }))} />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Run / Cancel Action */}
            <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="cs-row">
                <button
                  className="cs-btn cs-btn-primary"
                  style={{ flex: 1 }}
                  disabled={!items.length || running}
                  onClick={runBatchProcess}
                >
                  <Play size={15} /> {running ? `正在处理 (${progress.done}/${progress.total})...` : `开始批量处理 (${items.length}张)`}
                </button>
                {running && (
                  <button className="cs-btn cs-btn-danger" onClick={() => abortRef.current?.abort()}>
                    <Square size={14} /> 取消
                  </button>
                )}
              </div>

              {progress.total > 0 && (
                <div>
                  <div className="cs-row" style={{ justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span>
                      进度：{progress.done} / {progress.total}
                    </span>
                    <span>
                      成功 {progress.success} · 失败 {progress.failed}
                    </span>
                  </div>
                  <div className="cs-progress-track">
                    <div
                      className="cs-progress-bar"
                      style={{ width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Live Preview + Batch Queue Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {(tab === 'watermark' || tab === 'color') && activeItem && (
              <div className="cs-panel">
                <div className="cs-section-header" style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    实时效果预览：{activeItem.name}
                  </div>
                  {tab === 'color' && (
                    <div className="cs-row" style={{ width: 220 }}>
                      <span className="cs-muted">对比分割线</span>
                      <input type="range" min={0} max={100} className="cs-range" value={compareSplit} onChange={(e) => setCompareSplit(Number(e.target.value))} />
                    </div>
                  )}
                </div>
                <div
                  style={{
                    background: 'var(--cs-canvas-stage)',
                    borderRadius: 8,
                    padding: 12,
                    display: 'flex',
                    justifyContent: 'center',
                    maxHeight: 420,
                    overflow: 'hidden',
                  }}
                >
                  <canvas
                    ref={previewCanvasRef}
                    style={{
                      maxWidth: '100%',
                      maxHeight: 396,
                      objectFit: 'contain',
                      borderRadius: 6,
                      cursor: tab === 'watermark' && wm.position === 'custom' ? 'crosshair' : 'default',
                      touchAction: tab === 'watermark' && wm.position === 'custom' ? 'none' : 'auto',
                    }}
                    onPointerDown={(e) => {
                      draggingWmRef.current = true;
                      handlePreviewCanvasPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (draggingWmRef.current) handlePreviewCanvasPointer(e);
                    }}
                    onPointerUp={() => {
                      draggingWmRef.current = false;
                    }}
                  />
                </div>
              </div>
            )}

            <div className="cs-panel" style={{ overflowX: 'auto' }}>
              <div className="cs-section-header" style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  待处理图片队列（共 {items.length} 张 · 支持拖动行排序，点击行切换预览）
                </div>
              </div>

              {items.length === 0 ? (
                <label className="cs-dropzone" style={{ display: 'block' }}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>点击或拖入多张本地图片开始批量处理</div>
                  <div className="cs-muted">支持 JPG / PNG / WebP，本地内存安全释放，不上传服务器</div>
                </label>
              ) : (
                <table className="cs-batch-table">
                  <thead>
                    <tr>
                      <th>缩略图</th>
                      <th>文件名称 {tab === 'rename' ? '→ 重命名预览' : ''}</th>
                      <th>原始尺寸 / 大小</th>
                      <th>处理后尺寸 / 大小</th>
                      <th>状态</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const renameRow = renamePreviewRows.find((r) => r.id === item.id);
                      const isSel = activeItem?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          draggable
                          onDragStart={() => setDragRowId(item.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => reorderRow(item.id)}
                          onClick={() => setSelectedItemId(item.id)}
                          style={{
                            background: isSel ? 'var(--cs-primary-soft)' : 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          <td>
                            <img
                              src={item.outputUrl || item.previewUrl}
                              alt={item.name}
                              style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--cs-border)' }}
                            />
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {item.name}
                            </div>
                            {tab === 'rename' && renameRow && (
                              <div style={{ fontSize: 12, color: 'var(--cs-primary)', fontWeight: 700 }}>
                                → {renameRow.newName}
                              </div>
                            )}
                          </td>
                          <td>
                            <div>{item.width}×{item.height}</div>
                            <div className="cs-muted">{formatBytes(item.size)}</div>
                          </td>
                          <td>
                            {item.outputWidth ? (
                              <>
                                <div>{item.outputWidth}×{item.outputHeight}</div>
                                <div className="cs-muted">{formatBytes(item.outputSize || 0)}</div>
                              </>
                            ) : (
                              <span className="cs-muted">—</span>
                            )}
                          </td>
                          <td>
                            {item.status === 'pending' && <span className="cs-chip">待处理</span>}
                            {item.status === 'processing' && <span className="cs-chip cs-chip-primary">处理中</span>}
                            {item.status === 'done' && <span className="cs-badge-ok">已完成</span>}
                            {item.status === 'error' && (
                              <span className="cs-badge-err" title={item.errorMessage}>
                                失败
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="cs-row" style={{ gap: 4 }}>
                              {item.outputBlob && (
                                <button
                                  className="cs-btn cs-btn-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadBlob(item.outputBlob!, item.outputName || item.name);
                                  }}
                                  title="单张下载"
                                >
                                  <Download size={13} />
                                </button>
                              )}
                              <button
                                className="cs-btn cs-btn-ghost cs-btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeItem(item.id);
                                }}
                                title="移除"
                              >
                                <Trash2 size={13} color="#DC2626" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
