import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Download,
  Layers,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BrandProfile } from '../types/brand';
import {
  PRODUCT_MODULE_LIBRARY,
  createDefaultProductBlocks,
  renderPhotoCollage,
  renderProductDetailLongImage,
  type CollageMode,
  type CollagePhotoItem,
  type CollageStyleConfig,
  type ProductDetailBlock,
  type ProductModuleType,
} from '../collage/collageEngine';
import { createZipBlob, downloadBlob, getImageDimensions, readFileAsDataUrl } from '../utils/file';
import { uid } from '../utils/id';

interface CollagePageProps {
  incomingFiles?: File[];
  onConsumeIncomingFiles?: () => void;
  brands: BrandProfile[];
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const CollagePage: React.FC<CollagePageProps> = ({
  incomingFiles,
  onConsumeIncomingFiles,
  brands,
  onNotify,
}) => {
  const [config, setConfig] = useState<CollageStyleConfig>({
    mode: 'product-detail',
    targetWidth: 1080,
    targetHeight: 1080,
    gridCols: 2,
    customRowPattern: '1,2,1,2',
    spacing: 24,
    padding: 36,
    backgroundColor: '#F5F7FA',
    borderRadius: 14,
    showDivider: false,
    dividerColor: '#CBD5E1',
    cropMode: 'cover',
    headerTitle: '',
    headerSubtitle: '',
    footerText: '',
    brandLogoUrl: brands[0]?.logoDataUrl || '',
    primaryColor: brands[0]?.primaryColor || '#1A6BFF',
  });

  const [photos, setPhotos] = useState<CollagePhotoItem[]>([]);
  const [dragPhotoId, setDragPhotoId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<ProductDetailBlock[]>(() => createDefaultProductBlocks('doors'));
  const [editingBlockId, setEditingBlockId] = useState<string>('blk_brand');

  const [rendering, setRendering] = useState(false);
  const [previewSegments, setPreviewSegments] = useState<Array<{ url: string; blob: Blob; width: number; height: number; index: number }>>([]);
  const [metaResult, setMetaResult] = useState<{ totalW: number; totalH: number; wasSegmented: boolean } | null>(null);

  const addPhotos = async (fileList: File[] | FileList | null) => {
    if (!fileList || !fileList.length) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const added: CollagePhotoItem[] = [];
    for (const f of files) {
      try {
        const meta = await getImageDimensions(f);
        added.push({
          id: uid('ph'),
          file: f,
          name: f.name,
          src: meta.previewUrl,
          width: meta.width,
          height: meta.height,
          caption: '',
        });
      } catch {
        // skip
      }
    }
    if (added.length) {
      setPhotos((prev) => [...prev, ...added]);
      if (config.mode === 'product-detail') {
        setConfig((c) => ({ ...c, mode: 'vertical' }));
      }
    }
  };

  useEffect(() => {
    if (incomingFiles && incomingFiles.length > 0) {
      addPhotos(incomingFiles);
      onConsumeIncomingFiles?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingFiles]);

  const generateCollage = async () => {
    setRendering(true);
    try {
      const output =
        config.mode === 'product-detail'
          ? await renderProductDetailLongImage(blocks, config)
          : await renderPhotoCollage(photos, config);

      previewSegments.forEach((s) => URL.revokeObjectURL(s.url));

      const nextSegs: Array<{ url: string; blob: Blob; width: number; height: number; index: number }> = [];
      for (const seg of output.segments) {
        const blob = await new Promise<Blob>((resolve, reject) => {
          seg.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('长图编码失败'))), 'image/jpeg', 0.93);
        });
        seg.canvas.width = 1;
        seg.canvas.height = 1;
        nextSegs.push({
          url: URL.createObjectURL(blob),
          blob,
          width: seg.width,
          height: seg.height,
          index: seg.index,
        });
      }

      setPreviewSegments(nextSegs);
      setMetaResult({
        totalW: output.totalWidth,
        totalH: output.totalHeight,
        wasSegmented: output.wasSegmented,
      });
      onNotify(
        output.wasSegmented
          ? `长图总高 ${output.totalHeight}px，已自动分段为 ${nextSegs.length} 张高清图防止画布溢出`
          : `已生成高清长图（${output.totalWidth}×${output.totalHeight}px）`,
        'success',
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '生成长图失败', 'error');
    } finally {
      setRendering(false);
    }
  };

  const downloadOutput = async () => {
    if (!previewSegments.length) return;
    if (previewSegments.length === 1) {
      downloadBlob(previewSegments[0].blob, `长图详情_${previewSegments[0].width}x${previewSegments[0].height}.jpg`);
      onNotify('高清长图已下载', 'success');
      return;
    }
    const zip = await createZipBlob(
      previewSegments.map((s) => ({
        name: `长图分段_${String(s.index).padStart(2, '0')}_${s.width}x${s.height}.jpg`,
        blob: s.blob,
      })),
    );
    downloadBlob(zip, `高清长图分段_${previewSegments.length}张.zip`);
    onNotify(`已打包下载 ${previewSegments.length} 段高清长图 ZIP`, 'success');
  };

  const syncBrandToProductBlocks = (brand: BrandProfile) => {
    setConfig((c) => ({ ...c, primaryColor: brand.primaryColor, brandLogoUrl: brand.logoDataUrl || c.brandLogoUrl }));
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.type === 'brand-intro') {
          return {
            ...b,
            title: `${brand.name} · 品牌直供`,
            subtitle: brand.slogan || b.subtitle,
          };
        }
        if (b.type === 'contact') {
          return {
            ...b,
            phone: brand.phone || b.phone,
            wechat: brand.wechatId || b.wechat,
            address: brand.address || b.address,
            qrCodeUrl: brand.qrCodeDataUrl || b.qrCodeUrl,
          };
        }
        return b;
      }),
    );
    onNotify(`已将品牌「${brand.name}」的配色、联系方式与二维码同步到详情长图`, 'success');
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const addProductModule = (type: ProductModuleType) => {
    const label = PRODUCT_MODULE_LIBRARY.find((m) => m.type === type)?.label || '自定义模块';
    const newBlk: ProductDetailBlock = {
      id: uid('blk'),
      type,
      enabled: true,
      badge: type.toUpperCase(),
      title: label,
      subtitle: '点击编辑副标题说明',
      body: '在此填写详细的材质、工艺、卖点或服务说明。',
      bulletPoints: type === 'selling-points' ? ['核心优势一', '核心优势二'] : [],
      specs: type === 'specs' ? [{ label: '核心规格', value: '按实际型号填写' }] : [],
      images: [],
    };
    setBlocks((prev) => [...prev, newBlk]);
    setEditingBlockId(newBlk.id);
  };

  const activeBlock = blocks.find((b) => b.id === editingBlockId) || blocks[0];

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={20} color="#1A6BFF" />
              智能长图拼接 &amp; 产品详情页工坊
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              支持多图纵横拼接、网格拼图，并内置专为门窗 / 家具 / 全屋定制 / 建材 / 工厂产品打造的模块化详情长图引擎。
            </div>
          </div>
          <div className="cs-row-wrap">
            <button className="cs-btn cs-btn-primary" disabled={rendering} onClick={generateCollage}>
              {rendering ? '正在渲染高清长图...' : '立即生成高清长图'}
            </button>
            <button className="cs-btn cs-btn-soft" disabled={!previewSegments.length} onClick={downloadOutput}>
              <Download size={15} /> {previewSegments.length > 1 ? `打包下载分段 ZIP (${previewSegments.length}段)` : '下载高清长图'}
            </button>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="cs-tabs">
          {([
            { id: 'product-detail', label: '产品详情长图（门窗/家具/定制/工厂）' },
            { id: 'vertical', label: '纵向长图拼接' },
            { id: 'horizontal', label: '横向长图拼接' },
            { id: 'grid', label: '网格拼图' },
            { id: 'custom', label: '自定义排列拼图' },
          ] as Array<{ id: CollageMode; label: string }>).map((m) => (
            <button
              key={m.id}
              className={`cs-tab-btn ${config.mode === m.id ? 'active' : ''}`}
              onClick={() => setConfig((c) => ({ ...c, mode: m.id }))}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="cs-tool-layout">
          {/* LEFT PANEL */}
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {config.mode === 'product-detail' ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>电商产品详情长图配置</div>

                <div className="cs-row-wrap" style={{ gap: 6 }}>
                  <button className="cs-btn cs-btn-sm cs-btn-soft" onClick={() => setBlocks(createDefaultProductBlocks('doors'))}>
                    套用：门窗/建材模板
                  </button>
                  <button className="cs-btn cs-btn-sm" onClick={() => setBlocks(createDefaultProductBlocks('furniture'))}>
                    套用：家具/全屋定制模板
                  </button>
                </div>

                {brands.length > 0 && (
                  <div style={{ background: 'var(--cs-primary-soft)', padding: 10, borderRadius: 8 }}>
                    <div className="cs-label" style={{ color: 'var(--cs-primary)', marginBottom: 6 }}>
                      <span className="cs-row"><ShieldCheck size={13} /> 一键同步品牌资料与联系方式</span>
                    </div>
                    <div className="cs-row-wrap" style={{ gap: 6 }}>
                      {brands.map((b) => (
                        <button key={b.id} className="cs-btn cs-btn-sm" onClick={() => syncBrandToProductBlocks(b)}>
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">输出宽度 (px)</span>
                    <input type="number" className="cs-input" min={750} max={1600} value={config.targetWidth} onChange={(e) => setConfig((c) => ({ ...c, targetWidth: Number(e.target.value) || 1080 }))} />
                  </label>
                  <div className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">品牌主题色</span>
                    <div className="cs-color-row">
                      <input type="color" className="cs-color-picker" value={config.primaryColor} onChange={(e) => setConfig((c) => ({ ...c, primaryColor: e.target.value }))} />
                      <input className="cs-input" value={config.primaryColor} onChange={(e) => setConfig((c) => ({ ...c, primaryColor: e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Module Stack */}
                <div>
                  <div className="cs-label" style={{ marginBottom: 6 }}>
                    详情页模块顺序（共 {blocks.length} 块）
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {blocks.map((blk, idx) => (
                      <div
                        key={blk.id}
                        onClick={() => setEditingBlockId(blk.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 8px',
                          borderRadius: 8,
                          border: activeBlock?.id === blk.id ? '1.5px solid var(--cs-primary)' : '1px solid var(--cs-border)',
                          background: activeBlock?.id === blk.id ? 'var(--cs-primary-soft)' : 'var(--cs-surface)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={blk.enabled}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            setBlocks((prev) =>
                              prev.map((x) => (x.id === blk.id ? { ...x, enabled: e.target.checked } : x)),
                            )
                          }
                        />
                        <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {idx + 1}. {blk.title}
                        </div>
                        <button className="cs-btn cs-btn-ghost cs-btn-sm" style={{ padding: 3, minHeight: 22 }} onClick={(e) => { e.stopPropagation(); moveBlock(blk.id, -1); }}>
                          <ArrowUp size={13} />
                        </button>
                        <button className="cs-btn cs-btn-ghost cs-btn-sm" style={{ padding: 3, minHeight: 22 }} onClick={(e) => { e.stopPropagation(); moveBlock(blk.id, 1); }}>
                          <ArrowDown size={13} />
                        </button>
                        <button
                          className="cs-btn cs-btn-ghost cs-btn-sm"
                          style={{ padding: 3, minHeight: 22 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBlocks((prev) => prev.filter((x) => x.id !== blk.id));
                          }}
                        >
                          <Trash2 size={13} color="#DC2626" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Module Library */}
                <div style={{ borderTop: '1px solid var(--cs-border)', paddingTop: 10 }}>
                  <div className="cs-label" style={{ marginBottom: 6 }}>+ 追加详情模块</div>
                  <div className="cs-row-wrap" style={{ gap: 5 }}>
                    {PRODUCT_MODULE_LIBRARY.map((m) => (
                      <button key={m.type} className="cs-btn cs-btn-sm" onClick={() => addProductModule(m.type)}>
                        <Plus size={12} /> {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 800, fontSize: 15 }}>拼接参数与版式设置</div>
                <label className="cs-btn cs-btn-primary" style={{ width: '100%' }}>
                  <Upload size={15} /> 上传多张拼接图片（支持多选）
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                <div className="cs-grid-2">
                  {config.mode === 'horizontal' ? (
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">统一高度 (px)</span>
                      <input type="number" className="cs-input" value={config.targetHeight} onChange={(e) => setConfig((c) => ({ ...c, targetHeight: Number(e.target.value) || 1080 }))} />
                    </label>
                  ) : (
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">统一宽度 (px)</span>
                      <input type="number" className="cs-input" value={config.targetWidth} onChange={(e) => setConfig((c) => ({ ...c, targetWidth: Number(e.target.value) || 1080 }))} />
                    </label>
                  )}
                  <div className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">背景底色</span>
                    <input type="color" className="cs-color-picker" value={config.backgroundColor} onChange={(e) => setConfig((c) => ({ ...c, backgroundColor: e.target.value }))} />
                  </div>
                </div>

                {config.mode === 'grid' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">每行列数 {config.gridCols} 列</span>
                    <input type="range" min={2} max={5} className="cs-range" value={config.gridCols} onChange={(e) => setConfig((c) => ({ ...c, gridCols: Number(e.target.value) }))} />
                  </label>
                )}

                {config.mode === 'custom' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">每行张数排列（如 1,2,1,3）</span>
                    <input className="cs-input" value={config.customRowPattern} onChange={(e) => setConfig((c) => ({ ...c, customRowPattern: e.target.value }))} />
                  </label>
                )}

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">图片间距 {config.spacing}px</span>
                    <input type="range" min={0} max={80} className="cs-range" value={config.spacing} onChange={(e) => setConfig((c) => ({ ...c, spacing: Number(e.target.value) }))} />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">外边距 {config.padding}px</span>
                    <input type="range" min={0} max={100} className="cs-range" value={config.padding} onChange={(e) => setConfig((c) => ({ ...c, padding: Number(e.target.value) }))} />
                  </label>
                </div>

                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">图片圆角 {config.borderRadius}px</span>
                    <input type="range" min={0} max={48} className="cs-range" value={config.borderRadius} onChange={(e) => setConfig((c) => ({ ...c, borderRadius: Number(e.target.value) }))} />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">裁剪填充方式</span>
                    <select className="cs-select" value={config.cropMode} onChange={(e) => setConfig((c) => ({ ...c, cropMode: e.target.value as 'cover' | 'contain' }))}>
                      <option value="cover">等比铺满裁剪</option>
                      <option value="contain">等比完整保留</option>
                    </select>
                  </label>
                </div>

                <label className="cs-row" style={{ fontSize: 12 }}>
                  <input type="checkbox" checked={config.showDivider} onChange={(e) => setConfig((c) => ({ ...c, showDivider: e.target.checked }))} />
                  图片间显示细分隔线
                </label>

                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">页眉主标题（可选）</span>
                  <input className="cs-input" placeholder="如：实景案例合集" value={config.headerTitle} onChange={(e) => setConfig((c) => ({ ...c, headerTitle: e.target.value }))} />
                </label>
                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">页眉副标题（可选）</span>
                  <input className="cs-input" placeholder="如：2026 年度精选交付记录" value={config.headerSubtitle} onChange={(e) => setConfig((c) => ({ ...c, headerSubtitle: e.target.value }))} />
                </label>
                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">页脚文字（可选）</span>
                  <input className="cs-input" placeholder="如：咨询热线 / 品牌署名" value={config.footerText} onChange={(e) => setConfig((c) => ({ ...c, footerText: e.target.value }))} />
                </label>
              </>
            )}
          </div>

          {/* RIGHT PANEL: Block Editor / Photo Sorter + Live Rendered Output */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {config.mode === 'product-detail' && activeBlock && (
              <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  编辑模块内容：{activeBlock.title}
                </div>
                <div className="cs-grid-2">
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">顶部英文/小标签</span>
                    <input
                      className="cs-input"
                      value={activeBlock.badge}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, badge: e.target.value } : b)))
                      }
                    />
                  </label>
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">模块主标题</span>
                    <input
                      className="cs-input"
                      value={activeBlock.title}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, title: e.target.value } : b)))
                      }
                    />
                  </label>
                </div>

                <label className="cs-field" style={{ marginBottom: 0 }}>
                  <span className="cs-label">模块副标题</span>
                  <input
                    className="cs-input"
                    value={activeBlock.subtitle}
                    onChange={(e) =>
                      setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, subtitle: e.target.value } : b)))
                    }
                  />
                </label>

                {activeBlock.type !== 'hero' && activeBlock.type !== 'specs' && activeBlock.type !== 'selling-points' && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">详细说明文字</span>
                    <textarea
                      className="cs-textarea"
                      value={activeBlock.body}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, body: e.target.value } : b)))
                      }
                    />
                  </label>
                )}

                {(activeBlock.type === 'selling-points' || activeBlock.type === 'brand-intro' || activeBlock.type === 'materials' || activeBlock.type === 'craft') && (
                  <label className="cs-field" style={{ marginBottom: 0 }}>
                    <span className="cs-label">卖点/要点标签（每行一条）</span>
                    <textarea
                      className="cs-textarea"
                      value={activeBlock.bulletPoints.join('\n')}
                      onChange={(e) =>
                        setBlocks((prev) =>
                          prev.map((b) =>
                            b.id === activeBlock.id
                              ? { ...b, bulletPoints: e.target.value.split('\n') }
                              : b,
                          ),
                        )
                      }
                    />
                  </label>
                )}

                {activeBlock.type === 'specs' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="cs-label">
                      参数表格行
                      <button
                        className="cs-btn cs-btn-sm"
                        onClick={() =>
                          setBlocks((prev) =>
                            prev.map((b) =>
                              b.id === activeBlock.id
                                ? { ...b, specs: [...b.specs, { label: '新参数项', value: '具体数值或配置' }] }
                                : b,
                            ),
                          )
                        }
                      >
                        + 添加参数行
                      </button>
                    </div>
                    {activeBlock.specs.map((row, idx) => (
                      <div key={idx} className="cs-row">
                        <input
                          className="cs-input"
                          style={{ width: 150 }}
                          value={row.label}
                          onChange={(e) =>
                            setBlocks((prev) =>
                              prev.map((b) =>
                                b.id === activeBlock.id
                                  ? {
                                      ...b,
                                      specs: b.specs.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)),
                                    }
                                  : b,
                              ),
                            )
                          }
                        />
                        <input
                          className="cs-input"
                          style={{ flex: 1 }}
                          value={row.value}
                          onChange={(e) =>
                            setBlocks((prev) =>
                              prev.map((b) =>
                                b.id === activeBlock.id
                                  ? {
                                      ...b,
                                      specs: b.specs.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)),
                                    }
                                  : b,
                              ),
                            )
                          }
                        />
                        <button
                          className="cs-btn cs-btn-ghost cs-btn-sm"
                          onClick={() =>
                            setBlocks((prev) =>
                              prev.map((b) =>
                                b.id === activeBlock.id ? { ...b, specs: b.specs.filter((_, i) => i !== idx) } : b,
                              ),
                            )
                          }
                        >
                          <Trash2 size={13} color="#DC2626" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeBlock.type === 'contact' && (
                  <div className="cs-grid-2">
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">咨询电话</span>
                      <input className="cs-input" value={activeBlock.phone || ''} onChange={(e) => setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, phone: e.target.value } : b)))} />
                    </label>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">官方微信号</span>
                      <input className="cs-input" value={activeBlock.wechat || ''} onChange={(e) => setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, wechat: e.target.value } : b)))} />
                    </label>
                    <label className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">工厂/展厅地址</span>
                      <input className="cs-input" value={activeBlock.address || ''} onChange={(e) => setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, address: e.target.value } : b)))} />
                    </label>
                    <div className="cs-field" style={{ marginBottom: 0 }}>
                      <span className="cs-label">微信二维码图片</span>
                      <label className="cs-btn cs-btn-sm">
                        <Upload size={13} /> {activeBlock.qrCodeUrl ? '更换二维码' : '上传二维码'}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              const url = await readFileAsDataUrl(f);
                              setBlocks((prev) => prev.map((b) => (b.id === activeBlock.id ? { ...b, qrCodeUrl: url } : b)));
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )}

                {activeBlock.type !== 'specs' && activeBlock.type !== 'selling-points' && activeBlock.type !== 'contact' && (
                  <div>
                    <div className="cs-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="cs-label">模块实拍配图（已上传 {activeBlock.images.length} 张）</span>
                      <label className="cs-btn cs-btn-soft cs-btn-sm">
                        <Upload size={13} /> 上传实拍图
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            const urls = await Promise.all(files.map((f) => readFileAsDataUrl(f)));
                            setBlocks((prev) =>
                              prev.map((b) => (b.id === activeBlock.id ? { ...b, images: [...b.images, ...urls] } : b)),
                            );
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                    {activeBlock.images.length > 0 && (
                      <div className="cs-row-wrap">
                        {activeBlock.images.map((src, i) => (
                          <div key={i} style={{ position: 'relative' }}>
                            <img src={src} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--cs-border)' }} />
                            <button
                              onClick={() =>
                                setBlocks((prev) =>
                                  prev.map((b) =>
                                    b.id === activeBlock.id ? { ...b, images: b.images.filter((_, idx) => idx !== i) } : b,
                                  ),
                                )
                              }
                              style={{
                                position: 'absolute',
                                top: -6,
                                right: -6,
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                border: 'none',
                                background: '#DC2626',
                                color: '#fff',
                                fontSize: 12,
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {config.mode !== 'product-detail' && (
              <div className="cs-panel">
                <div className="cs-section-header" style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700 }}>已导入图片（{photos.length} 张 · 拖动卡片调整拼接顺序）</div>
                  {photos.length > 0 && (
                    <button className="cs-btn cs-btn-danger cs-btn-sm" onClick={() => setPhotos([])}>
                      清空图片
                    </button>
                  )}
                </div>
                {photos.length === 0 ? (
                  <div className="cs-muted">请在左侧点击「上传多张拼接图片」添加需要拼接的照片。</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                    {photos.map((p, idx) => (
                      <div
                        key={p.id}
                        draggable
                        onDragStart={() => setDragPhotoId(p.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (!dragPhotoId || dragPhotoId === p.id) return;
                          setPhotos((prev) => {
                            const copy = [...prev];
                            const from = copy.findIndex((x) => x.id === dragPhotoId);
                            const to = copy.findIndex((x) => x.id === p.id);
                            if (from < 0 || to < 0) return prev;
                            const [moved] = copy.splice(from, 1);
                            copy.splice(to, 0, moved);
                            return copy;
                          });
                          setDragPhotoId(null);
                        }}
                        style={{
                          border: '1px solid var(--cs-border)',
                          borderRadius: 8,
                          padding: 6,
                          background: 'var(--cs-surface-subtle)',
                          cursor: 'grab',
                        }}
                      >
                        <div className="cs-row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                          <span className="cs-chip cs-chip-primary">#{idx + 1}</span>
                          <button
                            className="cs-btn cs-btn-ghost cs-btn-sm"
                            style={{ padding: 2, minHeight: 20 }}
                            onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== p.id))}
                          >
                            <Trash2 size={12} color="#DC2626" />
                          </button>
                        </div>
                        <img src={p.src} alt={p.name} style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 6 }} />
                        <input
                          className="cs-input"
                          style={{ marginTop: 6, fontSize: 11, padding: '4px 6px' }}
                          placeholder="图片底部说明（可选）"
                          value={p.caption || ''}
                          onChange={(e) =>
                            setPhotos((prev) => prev.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Rendered Long Image Preview */}
            <div className="cs-panel">
              <div className="cs-section-header" style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 700 }}>
                  长图成品预览
                  {metaResult && (
                    <span className="cs-muted" style={{ marginLeft: 8 }}>
                      总尺寸 {metaResult.totalW} × {metaResult.totalH} px
                    </span>
                  )}
                </div>
              </div>

              {metaResult?.wasSegmented && (
                <div className="cs-alert cs-alert-warn" style={{ marginBottom: 12 }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    该长图总高度（{metaResult.totalH}px）超过单张 Canvas 安全上限，系统已自动按模块切分为 {previewSegments.length} 张高清图，避免生成空白图片，点击上方即可一键打包下载 ZIP。
                  </span>
                </div>
              )}

              {previewSegments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 16px' }} className="cs-muted">
                  点击右上角「立即生成高清长图」即可在此实时预览高清成品并下载。
                </div>
              ) : (
                <div
                  style={{
                    background: 'var(--cs-canvas-stage)',
                    padding: 14,
                    borderRadius: 10,
                    maxHeight: 680,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  {previewSegments.map((seg) => (
                    <div key={seg.index} style={{ width: '100%', maxWidth: 520, textAlign: 'center' }}>
                      {previewSegments.length > 1 && (
                        <div className="cs-row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                          <span className="cs-chip cs-chip-primary">
                            第 {seg.index} 段（{seg.width}×{seg.height}px）
                          </span>
                          <button
                            className="cs-btn cs-btn-sm"
                            onClick={() => downloadBlob(seg.blob, `长图分段_${String(seg.index).padStart(2, '0')}.jpg`)}
                          >
                            <Download size={12} /> 单独下载此段
                          </button>
                        </div>
                      )}
                      <img src={seg.url} alt={`长图第${seg.index}段`} style={{ width: '100%', borderRadius: 6, boxShadow: 'var(--cs-shadow-sm)' }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
