import React, { useEffect, useRef, useState } from 'react';
import { Download, Grid3x3, Info, Upload } from 'lucide-react';
import {
  computeGridCropRect,
  generateGridSlices,
  type GridSplitConfig,
  type GridSplitOutput,
} from '../grid-split/gridEngine';
import { createZipBlob, downloadBlob, loadImage, readFileAsDataUrl } from '../utils/file';
import { clamp } from '../utils/id';

const GRID_PRESETS = [
  { label: '3×3 九宫格', rows: 3, cols: 3 },
  { label: '2×2 四宫格', rows: 2, cols: 2 },
  { label: '4×4 十六宫格', rows: 4, cols: 4 },
  { label: '3×2 横六宫格', rows: 2, cols: 3 },
  { label: '2×3 竖六宫格', rows: 3, cols: 2 },
];

interface GridSplitPageProps {
  incomingFiles?: File[];
  onConsumeIncomingFiles?: () => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const GridSplitPage: React.FC<GridSplitPageProps> = ({
  incomingFiles,
  onConsumeIncomingFiles,
  onNotify,
}) => {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [platform, setPlatform] = useState<'moments' | 'xhs' | 'weibo'>('moments');
  const [config, setConfig] = useState<GridSplitConfig>({
    rows: 3,
    cols: 3,
    tileWidth: 600,
    tileHeight: 600,
    lockSquare: true,
    zoom: 1,
    panX: 0,
    panY: 0,
    format: 'png',
    quality: 0.94,
    gapPreviewPx: 14,
  });

  const [output, setOutput] = useState<GridSplitOutput | null>(null);
  const [slicing, setSlicing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; basePanX: number; basePanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
  });

  const loadSelectedFile = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setImageSrc(dataUrl);
    setOutput(null);
    setConfig((c) => ({ ...c, zoom: 1, panX: 0, panY: 0 }));
  };

  useEffect(() => {
    if (incomingFiles && incomingFiles.length > 0) {
      loadSelectedFile(incomingFiles[0]);
      onConsumeIncomingFiles?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingFiles]);

  // Draw live interactive crop & grid cut lines
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;
    let cancelled = false;
    loadImage(imageSrc)
      .then((img) => {
        if (cancelled) return;
        const tileH = config.lockSquare ? config.tileWidth : config.tileHeight;
        const totalAspect = (config.cols * config.tileWidth) / Math.max(1, config.rows * tileH);
        const maxSide = 460;
        const cw = totalAspect >= 1 ? maxSide : Math.round(maxSide * totalAspect);
        const ch = totalAspect >= 1 ? Math.round(maxSide / totalAspect) : maxSide;
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d')!;
        ctx.clearRect(0, 0, cw, ch);

        const crop = computeGridCropRect(
          img.naturalWidth,
          img.naturalHeight,
          totalAspect,
          config.zoom,
          config.panX,
          config.panY,
        );
        ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cw, ch);

        // Draw crisp cut grid lines & sequence badges
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        const cellW = cw / config.cols;
        const cellH = ch / config.rows;

        for (let c = 1; c < config.cols; c++) {
          ctx.beginPath();
          ctx.moveTo(c * cellW, 0);
          ctx.lineTo(c * cellW, ch);
          ctx.stroke();
        }
        for (let r = 1; r < config.rows; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * cellH);
          ctx.lineTo(cw, r * cellH);
          ctx.stroke();
        }

        // Order numbers
        let num = 1;
        for (let r = 0; r < config.rows; r++) {
          for (let c = 0; c < config.cols; c++) {
            const bx = c * cellW + 10;
            const by = r * cellH + 10;
            ctx.fillStyle = 'rgba(26, 107, 255, 0.88)';
            ctx.fillRect(bx, by, 28, 22);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(num).padStart(2, '0'), bx + 14, by + 11);
            num += 1;
          }
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [imageSrc, config]);

  const handleGenerate = async () => {
    if (!imageSrc) {
      onNotify('请先上传一张图片', 'error');
      return;
    }
    setSlicing(true);
    try {
      if (output) {
        output.slices.forEach((s) => URL.revokeObjectURL(s.previewUrl));
        URL.revokeObjectURL(output.overviewUrl);
      }
      const res = await generateGridSlices(imageSrc, config);
      setOutput(res);
      onNotify(`已成功切割为 ${res.slices.length} 张高清切片`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '切图失败', 'error');
    } finally {
      setSlicing(false);
    }
  };

  const downloadAllZip = async () => {
    if (!output) return;
    const entries = [
      ...output.slices.map((s) => ({ name: s.filename, blob: s.blob })),
      { name: '00_九宫格整体预览图.png', blob: output.overviewBlob },
    ];
    const zip = await createZipBlob(entries);
    downloadBlob(zip, `宫格切图_${config.rows}x${config.cols}.zip`);
    onNotify('已打包下载全部有序切片及整体预览图 ZIP', 'success');
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Grid3x3 size={20} color="#1A6BFF" />
              九宫格与自定义宫格切图
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              支持拖动平移与缩放裁剪区，自动按顺序编号（01~09），额外生成九宫格整体预览图。
            </div>
          </div>

          <div className="cs-row-wrap">
            <label className="cs-btn cs-btn-primary">
              <Upload size={15} /> 上传待切图片
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) loadSelectedFile(f);
                  e.target.value = '';
                }}
              />
            </label>
            <button className="cs-btn cs-btn-soft" disabled={!imageSrc || slicing} onClick={handleGenerate}>
              {slicing ? '切割中...' : `立即切割 (${config.rows * config.cols}张)`}
            </button>
            <button className="cs-btn" disabled={!output} onClick={downloadAllZip}>
              <Download size={15} /> 打包下载 ZIP
            </button>
          </div>
        </div>

        <div className="cs-tool-layout">
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>宫格规格与裁剪调整</div>

            <div className="cs-row-wrap" style={{ gap: 6 }}>
              {GRID_PRESETS.map((p) => (
                <button
                  key={p.label}
                  className={`cs-btn cs-btn-sm ${config.rows === p.rows && config.cols === p.cols ? 'cs-btn-primary' : ''}`}
                  onClick={() => setConfig((c) => ({ ...c, rows: p.rows, cols: p.cols }))}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="cs-grid-2">
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">自定义行数 (1~6)</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="cs-input"
                  value={config.rows}
                  onChange={(e) => setConfig((c) => ({ ...c, rows: clamp(Number(e.target.value) || 1, 1, 6) }))}
                />
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">自定义列数 (1~6)</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  className="cs-input"
                  value={config.cols}
                  onChange={(e) => setConfig((c) => ({ ...c, cols: clamp(Number(e.target.value) || 1, 1, 6) }))}
                />
              </label>
            </div>

            <div className="cs-grid-2">
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">单片宽度 (px)</span>
                <input
                  type="number"
                  min={200}
                  max={2000}
                  className="cs-input"
                  value={config.tileWidth}
                  onChange={(e) => setConfig((c) => ({ ...c, tileWidth: Number(e.target.value) || 600 }))}
                />
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">单片高度 (px)</span>
                <input
                  type="number"
                  min={200}
                  max={2000}
                  disabled={config.lockSquare}
                  className="cs-input"
                  value={config.lockSquare ? config.tileWidth : config.tileHeight}
                  onChange={(e) => setConfig((c) => ({ ...c, tileHeight: Number(e.target.value) || 600 }))}
                />
              </label>
            </div>

            <label className="cs-row" style={{ fontSize: 12 }}>
              <input
                type="checkbox"
                checked={config.lockSquare}
                onChange={(e) => setConfig((c) => ({ ...c, lockSquare: e.target.checked }))}
              />
              保持每张切片为 1:1 正方形（微信朋友圈推荐）
            </label>

            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">缩放画面 {Math.round(config.zoom * 100)}%</span>
              <input
                type="range"
                min={100}
                max={300}
                className="cs-range"
                value={Math.round(config.zoom * 100)}
                onChange={(e) => setConfig((c) => ({ ...c, zoom: Number(e.target.value) / 100 }))}
              />
            </label>

            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">发布平台参考</span>
              <select className="cs-select" value={platform} onChange={(e) => setPlatform(e.target.value as 'moments' | 'xhs' | 'weibo')}>
                <option value="moments">微信朋友圈（3×3 九宫格）</option>
                <option value="xhs">小红书多图拼版</option>
                <option value="weibo">微博九宫格</option>
              </select>
            </label>

            <div className="cs-alert cs-alert-info">
              <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>{platform === 'moments' ? '朋友圈九宫格发布顺序指南' : '发布顺序提示'}：</strong>
                请按文件编号从 <strong>01 → 02 → 03 → … → 09</strong> 依次勾选上传（从左到右、从上到下），发出后即可完整还原大图拼版效果！
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Interactive Cut Preview */}
            <div className="cs-panel">
              <div className="cs-section-header" style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 700 }}>交互切割预览（在图片上拖动可调整裁剪区域）</div>
              </div>
              {!imageSrc ? (
                <label className="cs-dropzone" style={{ display: 'block' }}>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) loadSelectedFile(f);
                      e.target.value = '';
                    }}
                  />
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>上传一张图片自动显示切割线</div>
                  <div className="cs-muted">支持拖动平移与放大构图，再一键生成有序切片</div>
                </label>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', background: 'var(--cs-canvas-stage)', padding: 14, borderRadius: 10 }}>
                  <canvas
                    ref={canvasRef}
                    style={{ maxWidth: '100%', borderRadius: 6, cursor: 'grab', touchAction: 'none' }}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      dragRef.current = {
                        active: true,
                        startX: e.clientX,
                        startY: e.clientY,
                        basePanX: config.panX,
                        basePanY: config.panY,
                      };
                    }}
                    onPointerMove={(e) => {
                      if (!dragRef.current.active) return;
                      const dx = (e.clientX - dragRef.current.startX) / 140;
                      const dy = (e.clientY - dragRef.current.startY) / 140;
                      setConfig((c) => ({
                        ...c,
                        panX: clamp(dragRef.current.basePanX - dx, -1, 1),
                        panY: clamp(dragRef.current.basePanY - dy, -1, 1),
                      }));
                    }}
                    onPointerUp={() => {
                      dragRef.current.active = false;
                    }}
                  />
                </div>
              )}
            </div>

            {/* Sliced Results */}
            {output && (
              <div className="cs-panel">
                <div className="cs-section-header" style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 700 }}>已生成切片预览（按顺序编号，支持单张或整包下载）</div>
                  <button
                    className="cs-btn cs-btn-soft cs-btn-sm"
                    onClick={() => downloadBlob(output.overviewBlob, '九宫格整体预览图.png')}
                  >
                    <Download size={13} /> 下载九宫格整体预览图
                  </button>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))`,
                    gap: 8,
                    maxWidth: 520,
                    margin: '0 auto',
                  }}
                >
                  {output.slices.map((s) => (
                    <div
                      key={s.filename}
                      style={{
                        border: '1px solid var(--cs-border)',
                        borderRadius: 6,
                        overflow: 'hidden',
                        background: 'var(--cs-surface)',
                      }}
                    >
                      <img src={s.previewUrl} alt={s.filename} style={{ width: '100%', display: 'block' }} />
                      <div className="cs-row" style={{ justifyContent: 'space-between', padding: '4px 6px', fontSize: 11 }}>
                        <span style={{ fontWeight: 700 }}>{s.filename}</span>
                        <button
                          className="cs-btn cs-btn-ghost cs-btn-sm"
                          style={{ padding: 2, minHeight: 20 }}
                          onClick={() => downloadBlob(s.blob, s.filename)}
                          title={`下载 ${s.filename}`}
                        >
                          <Download size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
