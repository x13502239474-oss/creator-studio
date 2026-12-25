import React, { useState } from 'react';
import { AlertTriangle, Check, Download, Share2, Sparkles, X } from 'lucide-react';
import type { EditorProject, ExportOptions, PlatformPreset } from '../../types/editor';
import { PLATFORM_PRESETS } from '../presets/platforms';
import { checkExportMemorySafety, exportSceneToBlob } from '../canvas/renderEngine';
import { adaptProjectToPlatform } from '../canvas/adaptPlatform';
import { createZipBlob, downloadBlob, isIOSDevice, shareOrDownloadBlob } from '../../utils/file';
import type { ImageSavePreviewData } from '../../components/CommonModals';

interface ExportModalProps {
  open: boolean;
  project: EditorProject;
  defaultWatermarkText?: string;
  onClose: () => void;
  onShowMobilePreview: (data: ImageSavePreviewData) => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  defaultWatermarkText = '',
  onClose,
  onShowMobilePreview,
  onNotify,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [scale, setScale] = useState<number>(2);
  const [customScale, setCustomScale] = useState<string>('1.5');
  const [useCustomScale, setUseCustomScale] = useState(false);
  const [quality, setQuality] = useState(0.92);
  const [transparentBg, setTransparentBg] = useState(false);
  const [includeBackground, setIncludeBackground] = useState(true);
  const [includeWatermark, setIncludeWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState(defaultWatermarkText || '自媒体视觉工坊');
  const [filename, setFilename] = useState(project.name || '封面导出');
  const [exporting, setExporting] = useState(false);

  if (!open) return null;

  const effectiveScale = useCustomScale ? Math.max(0.25, Math.min(5, Number(customScale) || 1)) : scale;
  const safety = checkExportMemorySafety(project.width, project.height, effectiveScale);

  const runExport = async (preferShare = false) => {
    setExporting(true);
    try {
      const ext = format === 'jpeg' ? 'jpg' : format;
      const safeName = `${(filename || 'cover').replace(/[<>:"/\\|?*]/g, '_')}_${safety.outputWidth}x${safety.outputHeight}.${ext}`;
      const opts: ExportOptions = {
        format,
        scale: effectiveScale,
        quality,
        transparentBg: format !== 'jpeg' && transparentBg,
        includeBackground,
        includeWatermark,
        watermarkText,
        watermarkOpacity: 0.55,
        filename: safeName,
      };
      const blob = await exportSceneToBlob(project, opts);
      if (isIOSDevice() && !preferShare) {
        const url = URL.createObjectURL(blob);
        onShowMobilePreview({
          url,
          blob,
          filename: safeName,
          width: safety.outputWidth,
          height: safety.outputHeight,
        });
        onClose();
      } else {
        const mode = await shareOrDownloadBlob(blob, safeName, preferShare);
        onNotify(mode === 'shared' ? '已调起系统分享保存高清图片' : `已导出 ${safeName}`, 'success');
        onClose();
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导出失败', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="cs-modal-backdrop" onClick={onClose}>
      <div className="cs-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cs-modal-header">
          <span>高清图片导出中心</span>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="cs-modal-body">
          <div className="cs-field">
            <label className="cs-label">导出文件名称</label>
            <input className="cs-input" value={filename} onChange={(e) => setFilename(e.target.value)} />
          </div>

          <div className="cs-grid-2">
            <div className="cs-field">
              <label className="cs-label">图片格式</label>
              <div className="cs-row">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    className={`cs-btn cs-btn-sm ${format === fmt ? 'cs-btn-primary' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setFormat(fmt)}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="cs-field">
              <label className="cs-label">导出倍率</label>
              <div className="cs-row" style={{ gap: 4 }}>
                {[1, 2, 3, 4].map((s) => (
                  <button
                    key={s}
                    className={`cs-btn cs-btn-sm ${!useCustomScale && scale === s ? 'cs-btn-primary' : ''}`}
                    style={{ flex: 1, padding: '5px 4px' }}
                    onClick={() => {
                      setUseCustomScale(false);
                      setScale(s);
                    }}
                  >
                    {s}×
                  </button>
                ))}
                <button
                  className={`cs-btn cs-btn-sm ${useCustomScale ? 'cs-btn-primary' : ''}`}
                  onClick={() => setUseCustomScale(true)}
                >
                  自定义
                </button>
              </div>
              {useCustomScale && (
                <input
                  type="number"
                  step={0.1}
                  min={0.25}
                  max={5}
                  className="cs-input"
                  style={{ marginTop: 6 }}
                  value={customScale}
                  onChange={(e) => setCustomScale(e.target.value)}
                />
              )}
            </div>
          </div>

          <div className="cs-alert cs-alert-info" style={{ marginBottom: 12 }}>
            <div>
              <strong>最终导出分辨率：</strong>
              {safety.outputWidth} × {safety.outputHeight} px（基于原始逻辑画布 {project.width}×{project.height} 重新高清渲染，非屏幕截图）
            </div>
          </div>

          {!safety.safe && (
            <div className="cs-alert cs-alert-warn" style={{ marginBottom: 12 }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{safety.warning}</span>
            </div>
          )}

          {format !== 'png' && (
            <div className="cs-field">
              <label className="cs-label">
                图片质量 <span>{Math.round(quality * 100)}%</span>
              </label>
              <input
                type="range"
                min={30}
                max={100}
                className="cs-range"
                value={Math.round(quality * 100)}
                onChange={(e) => setQuality(Number(e.target.value) / 100)}
              />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            <label className="cs-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={includeBackground}
                onChange={(e) => setIncludeBackground(e.target.checked)}
              />
              包含画布背景
            </label>

            {format !== 'jpeg' && (
              <label className="cs-row" style={{ fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                />
                导出为透明背景（仅 PNG / WebP 有效）
              </label>
            )}

            <label className="cs-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={includeWatermark}
                onChange={(e) => setIncludeWatermark(e.target.checked)}
              />
              右下角附带品牌文字水印
            </label>

            {includeWatermark && (
              <input
                className="cs-input"
                placeholder="输入导出水印文字"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
              />
            )}
          </div>
        </div>

        <div className="cs-modal-footer">
          <button className="cs-btn" disabled={exporting} onClick={() => runExport(true)}>
            <Share2 size={15} /> 系统分享
          </button>
          <button className="cs-btn cs-btn-primary" disabled={exporting} onClick={() => runExport(false)}>
            <Download size={15} /> {exporting ? '正在高清渲染...' : '导出高清图片'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface AdaptPlatformModalProps {
  open: boolean;
  project: EditorProject;
  onClose: () => void;
  onOpenAdapted: (adapted: EditorProject) => void;
  onSaveAdapted: (adapted: EditorProject) => Promise<void>;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const AdaptPlatformModal: React.FC<AdaptPlatformModalProps> = ({
  open,
  project,
  onClose,
  onOpenAdapted,
  onSaveAdapted,
  onNotify,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(['xhs-3-4', 'dy-9-16', 'wx-head', 'bili-16-9']);
  const [results, setResults] = useState<Array<{ preset: PlatformPreset; adapted: EditorProject }>>([]);
  const [exportingZip, setExportingZip] = useState(false);

  if (!open) return null;

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const generateCopies = () => {
    const chosen = PLATFORM_PRESETS.filter((p) => selectedIds.includes(p.id));
    if (!chosen.length) {
      onNotify('请至少勾选一个目标平台尺寸', 'error');
      return;
    }
    const built = chosen.map((preset) => ({
      preset,
      adapted: adaptProjectToPlatform(project, preset),
    }));
    setResults(built);
    onNotify(`已智能适配 ${built.length} 个平台版本（等比排版，不拉伸变形）`, 'success');
  };

  const downloadAllZip = async () => {
    if (!results.length) return;
    setExportingZip(true);
    try {
      const entries: Array<{ name: string; blob: Blob }> = [];
      for (const r of results) {
        const blob = await exportSceneToBlob(r.adapted, {
          format: 'png',
          scale: 1,
          quality: 0.94,
          transparentBg: false,
          includeBackground: true,
          includeWatermark: false,
          filename: `${r.preset.platform}_${r.preset.width}x${r.preset.height}.png`,
        });
        entries.push({
          name: `${project.name}_${r.preset.platform}_${r.preset.width}x${r.preset.height}.png`,
          blob,
        });
      }
      const zip = await createZipBlob(entries);
      downloadBlob(zip, `${project.name}_多平台适配包.zip`);
      onNotify('多平台封面 ZIP 已打包下载', 'success');
    } catch {
      onNotify('批量打包失败', 'error');
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="cs-modal-backdrop" onClick={onClose}>
      <div className="cs-modal cs-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="cs-modal-header">
          <span className="cs-row">
            <Sparkles size={17} color="#1A6BFF" />
            一键多平台智能适配
          </span>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="cs-modal-body">
          <div className="cs-alert cs-alert-info" style={{ marginBottom: 14 }}>
            智能适配会保留原始排版层级、等比缩放前景元素、自动铺满背景并重排中文换行（绝不强行拉伸变形）。生成后支持逐个打开微调或一键打包导出。
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 8, marginBottom: 16 }}>
            {PLATFORM_PRESETS.slice(0, 14).map((p) => {
              const checked = selectedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => toggle(p.id)}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: checked ? '1.5px solid var(--cs-primary)' : '1px solid var(--cs-border)',
                    background: checked ? 'var(--cs-primary-soft)' : 'var(--cs-surface)',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{p.label}</div>
                    <div className="cs-muted">
                      {p.width}×{p.height} ({p.ratioLabel})
                    </div>
                  </div>
                  {checked && <Check size={16} color="#1A6BFF" />}
                </button>
              );
            })}
          </div>

          <div className="cs-row-wrap" style={{ marginBottom: 16 }}>
            <button className="cs-btn cs-btn-primary" onClick={generateCopies}>
              生成适配副本 ({selectedIds.length})
            </button>
            {results.length > 0 && (
              <button className="cs-btn cs-btn-soft" disabled={exportingZip} onClick={downloadAllZip}>
                <Download size={14} /> {exportingZip ? '正在打包...' : '全部导出为 ZIP'}
              </button>
            )}
          </div>

          {results.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="cs-label">已生成的适配副本（可逐个打开检查或保存到项目库）</div>
              {results.map(({ preset, adapted }) => (
                <div
                  key={preset.id}
                  className="cs-row"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    border: '1px solid var(--cs-border)',
                    borderRadius: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{adapted.name}</div>
                    <div className="cs-muted">
                      {adapted.width} × {adapted.height} px · {adapted.layers.length} 个可编辑图层
                    </div>
                  </div>
                  <div className="cs-row">
                    <button
                      className="cs-btn cs-btn-sm"
                      onClick={async () => {
                        await onSaveAdapted(adapted);
                        onNotify(`已保存「${adapted.name}」到我的项目`, 'success');
                      }}
                    >
                      存为副本
                    </button>
                    <button
                      className="cs-btn cs-btn-primary cs-btn-sm"
                      onClick={() => {
                        onOpenAdapted(adapted);
                        onClose();
                      }}
                    >
                      打开微调
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
