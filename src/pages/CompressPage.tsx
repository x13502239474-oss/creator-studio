import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, Minimize2, Play, Square, Trash2, Upload } from 'lucide-react';
import type { BatchImageItem, CompressConfig } from '../types/batch';
import { createZipBlob, downloadBlob, getExtFromMime, getImageDimensions } from '../utils/file';
import { formatBytes, uid } from '../utils/id';
import { runBatchQueue } from '../batch/queueRunner';
import { processImageCompress } from '../batch/compress/compressEngine';

const TARGET_PRESETS = [
  { label: '100 KB', bytes: 100 * 1024 },
  { label: '200 KB', bytes: 200 * 1024 },
  { label: '500 KB', bytes: 500 * 1024 },
  { label: '1 MB', bytes: 1024 * 1024 },
  { label: '2 MB', bytes: 2 * 1024 * 1024 },
  { label: '5 MB', bytes: 5 * 1024 * 1024 },
];

interface CompressPageProps {
  incomingFiles?: File[];
  onConsumeIncomingFiles?: () => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const CompressPage: React.FC<CompressPageProps> = ({
  incomingFiles,
  onConsumeIncomingFiles,
  onNotify,
}) => {
  const [items, setItems] = useState<BatchImageItem[]>([]);
  const [customKB, setCustomKB] = useState(500);
  const [config, setConfig] = useState<CompressConfig>({
    targetBytes: 500 * 1024,
    mode: 'auto-balance',
    customQuality: 0.78,
    outputFormat: 'auto',
    allowDownscale: true,
    minWidth: 480,
  });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, success: 0, failed: 0 });
  const abortRef = useRef<AbortController | null>(null);

  const addFiles = async (fileList: File[] | FileList | null) => {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const added: BatchImageItem[] = [];
    for (const file of files) {
      try {
        const meta = await getImageDimensions(file);
        added.push({
          id: uid('cmp'),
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
    if (added.length) setItems((prev) => [...prev, ...added]);
  };

  useEffect(() => {
    if (incomingFiles && incomingFiles.length > 0) {
      addFiles(incomingFiles);
      onConsumeIncomingFiles?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingFiles]);

  const runCompress = async (overrideCfg?: CompressConfig, onlyIds?: string[]) => {
    const activeCfg = overrideCfg || config;
    const targets = onlyIds ? items.filter((i) => onlyIds.includes(i.id)) : items;
    if (!targets.length) {
      onNotify('请先上传需要压缩的图片', 'error');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({ done: 0, total: targets.length, success: 0, failed: 0 });

    const summary = await runBatchQueue({
      items: targets,
      concurrency: 2,
      signal: controller.signal,
      onItemStart: (item) => {
        setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, status: 'processing', warningMessage: undefined } : it)));
      },
      worker: async (item) => {
        const res = await processImageCompress(item.file, activeCfg);
        const stem = item.name.replace(/\.[^.]+$/, '');
        return {
          ...res,
          outName: `${stem}_compressed.${getExtFromMime(res.mime)}`,
        };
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
              outputQuality: res.quality,
              warningMessage: res.reachedTarget ? undefined : res.warningMessage,
            };
          }),
        );
      },
      onItemError: (item, err) => {
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'error', errorMessage: err.message } : it)),
        );
      },
      onProgress: (done, total, success, failed) => setProgress({ done, total, success, failed }),
    });

    setRunning(false);
    abortRef.current = null;
    if (!summary.cancelled) {
      onNotify(`批量压缩完成：已处理 ${summary.success} 张`, 'success');
    }
  };

  const downloadZip = async () => {
    const done = items.filter((i) => i.status === 'done' && i.outputBlob);
    if (!done.length) return;
    const zip = await createZipBlob(done.map((i) => ({ name: i.outputName || i.name, blob: i.outputBlob! })));
    downloadBlob(zip, `批量压缩_${done.length}张.zip`);
    onNotify(`已打包下载 ${done.length} 张压缩图片`, 'success');
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Minimize2 size={20} color="#1A6BFF" />
              指定体积精准图片压缩
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              采用二分画质搜索算法真实逼近目标大小；若受原始尺寸或 PNG 无损限制无法达标，将如实提示并支持缩小尺寸重压。
            </div>
          </div>

          <div className="cs-row-wrap">
            <label className="cs-btn cs-btn-primary">
              <Upload size={15} /> 添加图片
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
            <button className="cs-btn cs-btn-soft" disabled={!items.some((i) => i.outputBlob)} onClick={downloadZip}>
              <Download size={15} /> 打包下载 ZIP
            </button>
            <button className="cs-btn cs-btn-danger" disabled={!items.length || running} onClick={() => setItems([])}>
              <Trash2 size={15} /> 清空
            </button>
          </div>
        </div>

        <div className="cs-tool-layout">
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>目标体积与压缩策略</div>

            <div className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">快捷目标大小</span>
              <div className="cs-grid-3" style={{ gap: 6 }}>
                {TARGET_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    className={`cs-btn cs-btn-sm ${config.targetBytes === p.bytes ? 'cs-btn-primary' : ''}`}
                    onClick={() => {
                      setCustomKB(Math.round(p.bytes / 1024));
                      setConfig((prev) => ({ ...prev, targetBytes: p.bytes }));
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">自定义目标大小 (KB)</span>
              <input
                type="number"
                className="cs-input"
                min={20}
                max={20480}
                value={customKB}
                onChange={(e) => {
                  const kb = Math.max(20, Number(e.target.value) || 100);
                  setCustomKB(kb);
                  setConfig((prev) => ({ ...prev, targetBytes: kb * 1024 }));
                }}
              />
            </label>

            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">压缩模式</span>
              <select
                className="cs-select"
                value={config.mode}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    mode: e.target.value as CompressConfig['mode'],
                    allowDownscale: e.target.value !== 'keep-size',
                  }))
                }
              >
                <option value="auto-balance">自动平衡（推荐：画质与尺寸协同）</option>
                <option value="keep-size">保持原始尺寸，优先降低画质</option>
                <option value="keep-quality">优先保证高画质，适当缩小尺寸</option>
                <option value="custom-quality">自定义固定质量输出</option>
              </select>
            </label>

            {config.mode === 'custom-quality' && (
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">自定义画质 {Math.round(config.customQuality * 100)}%</span>
                <input
                  type="range"
                  min={15}
                  max={100}
                  className="cs-range"
                  value={Math.round(config.customQuality * 100)}
                  onChange={(e) => setConfig((prev) => ({ ...prev, customQuality: Number(e.target.value) / 100 }))}
                />
              </label>
            )}

            <label className="cs-field" style={{ marginBottom: 0 }}>
              <span className="cs-label">输出编码格式</span>
              <select
                className="cs-select"
                value={config.outputFormat}
                onChange={(e) => setConfig((prev) => ({ ...prev, outputFormat: e.target.value as CompressConfig['outputFormat'] }))}
              >
                <option value="auto">智能推荐（JPG / WebP，更易达标）</option>
                <option value="jpeg">JPG（通用兼容性最佳）</option>
                <option value="webp">WebP（同画质体积最小）</option>
                <option value="png">PNG（无损透明，仅靠缩尺寸减体积）</option>
              </select>
            </label>

            {config.mode !== 'keep-size' && config.mode !== 'custom-quality' && (
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">允许缩小后的最小宽度 (px)</span>
                <input
                  type="number"
                  className="cs-input"
                  min={200}
                  max={2400}
                  value={config.minWidth}
                  onChange={(e) => setConfig((prev) => ({ ...prev, minWidth: Number(e.target.value) || 480 }))}
                />
              </label>
            )}

            <div className="cs-row">
              <button
                className="cs-btn cs-btn-primary"
                style={{ flex: 1 }}
                disabled={!items.length || running}
                onClick={() => runCompress()}
              >
                <Play size={15} /> {running ? `压缩中 (${progress.done}/${progress.total})` : `开始批量压缩 (${items.length}张)`}
              </button>
              {running && (
                <button className="cs-btn cs-btn-danger" onClick={() => abortRef.current?.abort()}>
                  <Square size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="cs-panel" style={{ overflowX: 'auto' }}>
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
                <div style={{ fontWeight: 700, marginBottom: 4 }}>选择一张或多张图片进行指定体积压缩</div>
                <div className="cs-muted">电商上传、公众号限制 2MB / 500KB、小红书配图精准控图利器</div>
              </label>
            ) : (
              <table className="cs-batch-table">
                <thead>
                  <tr>
                    <th>预览</th>
                    <th>文件名</th>
                    <th>原始信息</th>
                    <th>压缩结果</th>
                    <th>节省比例 / 质量</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const savedPct =
                      item.outputSize !== undefined
                        ? Math.round(((item.size - item.outputSize) / Math.max(1, item.size)) * 100)
                        : null;
                    return (
                      <tr key={item.id}>
                        <td>
                          <img src={item.outputUrl || item.previewUrl} alt={item.name} style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }} />
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.name}
                          </div>
                          {item.warningMessage && (
                            <div style={{ marginTop: 4, fontSize: 11, color: '#92400E', background: '#FFFBEB', padding: '4px 6px', borderRadius: 4 }}>
                              <AlertTriangle size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                              {item.warningMessage}
                              <button
                                className="cs-btn cs-btn-sm"
                                style={{ marginLeft: 6, padding: '1px 6px', minHeight: 22 }}
                                onClick={() =>
                                  runCompress(
                                    { ...config, mode: 'auto-balance', allowDownscale: true, minWidth: 300, outputFormat: 'jpeg' },
                                    [item.id],
                                  )
                                }
                              >
                                进一步缩小尺寸重压
                              </button>
                            </div>
                          )}
                        </td>
                        <td>
                          <div>{formatBytes(item.size)}</div>
                          <div className="cs-muted">{item.width}×{item.height}</div>
                        </td>
                        <td>
                          {item.outputSize !== undefined ? (
                            <>
                              <div style={{ fontWeight: 700, color: item.warningMessage ? 'var(--cs-warning)' : 'var(--cs-success)' }}>
                                {formatBytes(item.outputSize)}
                              </div>
                              <div className="cs-muted">{item.outputWidth}×{item.outputHeight}</div>
                            </>
                          ) : (
                            <span className="cs-muted">—</span>
                          )}
                        </td>
                        <td>
                          {savedPct !== null ? (
                            <>
                              <span className={savedPct >= 0 ? 'cs-badge-ok' : 'cs-badge-warn'}>
                                {savedPct >= 0 ? `节省 ${savedPct}%` : `增加 ${Math.abs(savedPct)}%`}
                              </span>
                              <div className="cs-muted" style={{ marginTop: 3 }}>
                                质量：{Math.round((item.outputQuality || 1) * 100)}%
                              </div>
                            </>
                          ) : (
                            <span className="cs-chip">待压缩</span>
                          )}
                        </td>
                        <td>
                          <div className="cs-row" style={{ gap: 4 }}>
                            {item.outputBlob && (
                              <button className="cs-btn cs-btn-sm" onClick={() => downloadBlob(item.outputBlob!, item.outputName || item.name)}>
                                <Download size={13} />
                              </button>
                            )}
                            <button
                              className="cs-btn cs-btn-ghost cs-btn-sm"
                              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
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
  );
};
