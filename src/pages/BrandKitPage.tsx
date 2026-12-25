import React, { useState } from 'react';
import { Download, Plus, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import type { BrandProfile } from '../types/brand';
import { SYSTEM_FONTS } from '../editor/presets/platforms';
import { downloadBlob, readFileAsDataUrl } from '../utils/file';
import { uid } from '../utils/id';

interface BrandKitPageProps {
  brands: BrandProfile[];
  onSaveBrand: (brand: BrandProfile) => Promise<void>;
  onDeleteBrand: (id: string) => Promise<void>;
  onNotify: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

function makeEmptyBrand(name = '新品牌方案'): BrandProfile {
  return {
    id: uid('brand'),
    name,
    primaryColor: '#1A6BFF',
    secondaryColor: '#0F1D3A',
    accentColor: '#00A8E8',
    fontFamily: SYSTEM_FONTS[0].value,
    slogan: '本地匠心制造 · 品质看得见',
    wechatId: '',
    phone: '',
    address: '',
    defaultWatermarkText: name,
    defaultWatermarkOpacity: 0.72,
    defaultWatermarkPosition: 'bottom-right',
    titleStyles: [
      {
        id: uid('ts'),
        name: '品牌标准大标题',
        fontFamily: SYSTEM_FONTS[0].value,
        fontWeight: 900,
        color: '#0F1D3A',
        highlightColor: '#1A6BFF',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export const BrandKitPage: React.FC<BrandKitPageProps> = ({
  brands,
  onSaveBrand,
  onDeleteBrand,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState<string>(brands[0]?.id || '');
  const [draft, setDraft] = useState<BrandProfile>(() => brands[0] || makeEmptyBrand('我的主力品牌'));

  const selectBrand = (b: BrandProfile) => {
    setSelectedId(b.id);
    setDraft(JSON.parse(JSON.stringify(b)));
  };

  const handleCreateNew = () => {
    const fresh = makeEmptyBrand(`品牌方案 ${brands.length + 1}`);
    setSelectedId(fresh.id);
    setDraft(fresh);
  };

  const handleSave = async () => {
    if (!draft.name.trim()) {
      onNotify('请输入品牌名称', 'error');
      return;
    }
    const toSave: BrandProfile = {
      ...draft,
      name: draft.name.trim(),
      updatedAt: Date.now(),
    };
    await onSaveBrand(toSave);
    setSelectedId(toSave.id);
    onNotify(`品牌方案「${toSave.name}」已保存到本地 IndexedDB`, 'success');
  };

  const exportBrandJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `品牌方案_${draft.name}.json`);
    onNotify('已导出品牌方案 JSON 文件', 'success');
  };

  const importBrandJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as BrandProfile;
      if (!parsed || !parsed.name) throw new Error('品牌文件缺少 name 字段');
      const imported: BrandProfile = {
        ...makeEmptyBrand(parsed.name),
        ...parsed,
        id: uid('brand'),
        updatedAt: Date.now(),
      };
      await onSaveBrand(imported);
      selectBrand(imported);
      onNotify(`已导入品牌方案：${imported.name}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入品牌方案失败', 'error');
    }
  };

  return (
    <div className="cs-page-scroll">
      <div className="cs-container" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={20} color="#1A6BFF" />
              品牌素材库（本地资产中心）
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              支持创建多套品牌/自媒体账号方案，在封面编辑器、产品详情长图与批量水印中一键复用。
            </div>
          </div>
          <div className="cs-row-wrap">
            <button className="cs-btn cs-btn-primary" onClick={handleCreateNew}>
              <Plus size={15} /> 新建品牌方案
            </button>
            <label className="cs-btn">
              <Upload size={15} /> 导入品牌 JSON
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importBrandJson(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        <div className="cs-tool-layout">
          {/* Left list of brand profiles */}
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>已保存品牌方案 ({brands.length})</div>
            {brands.length === 0 ? (
              <div className="cs-muted">暂未保存品牌方案，请在右侧填写资料并点击保存。</div>
            ) : (
              brands.map((b) => (
                <div
                  key={b.id}
                  onClick={() => selectBrand(b)}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: selectedId === b.id ? '1.5px solid var(--cs-primary)' : '1px solid var(--cs-border)',
                    background: selectedId === b.id ? 'var(--cs-primary-soft)' : 'var(--cs-surface)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div className="cs-row" style={{ minWidth: 0 }}>
                    {b.logoDataUrl ? (
                      <img src={b.logoDataUrl} alt={b.name} style={{ width: 38, height: 38, objectFit: 'contain', borderRadius: 6, background: '#fff', border: '1px solid var(--cs-border)' }} />
                    ) : (
                      <div style={{ width: 38, height: 38, borderRadius: 6, background: b.primaryColor, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                        {b.name.slice(0, 1)}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.name}</div>
                      <div className="cs-muted">{b.wechatId || b.phone || b.slogan || '未填联系方式'}</div>
                    </div>
                  </div>
                  <button
                    className="cs-btn cs-btn-ghost cs-btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`确定删除品牌方案「${b.name}」吗？`)) {
                        onDeleteBrand(b.id);
                      }
                    }}
                  >
                    <Trash2 size={14} color="#DC2626" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Right Brand Editor */}
          <div className="cs-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="cs-section-header" style={{ marginBottom: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>编辑品牌方案：{draft.name}</div>
              <div className="cs-row">
                <button className="cs-btn cs-btn-sm" onClick={exportBrandJson}>
                  <Download size={14} /> 导出 JSON
                </button>
                <button className="cs-btn cs-btn-primary cs-btn-sm" onClick={handleSave}>
                  <Save size={14} /> 保存品牌方案
                </button>
              </div>
            </div>

            <div className="cs-grid-2">
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">品牌 / 自媒体账号名称</span>
                <input className="cs-input" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">品牌口号 / Slogan</span>
                <input className="cs-input" value={draft.slogan} onChange={(e) => setDraft((d) => ({ ...d, slogan: e.target.value }))} />
              </label>
            </div>

            <div className="cs-grid-3">
              <div className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">品牌主色</span>
                <div className="cs-color-row">
                  <input type="color" className="cs-color-picker" value={draft.primaryColor} onChange={(e) => setDraft((d) => ({ ...d, primaryColor: e.target.value }))} />
                  <input className="cs-input" value={draft.primaryColor} onChange={(e) => setDraft((d) => ({ ...d, primaryColor: e.target.value }))} />
                </div>
              </div>
              <div className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">品牌辅助深色</span>
                <div className="cs-color-row">
                  <input type="color" className="cs-color-picker" value={draft.secondaryColor} onChange={(e) => setDraft((d) => ({ ...d, secondaryColor: e.target.value }))} />
                  <input className="cs-input" value={draft.secondaryColor} onChange={(e) => setDraft((d) => ({ ...d, secondaryColor: e.target.value }))} />
                </div>
              </div>
              <div className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">点缀强调色</span>
                <div className="cs-color-row">
                  <input type="color" className="cs-color-picker" value={draft.accentColor} onChange={(e) => setDraft((d) => ({ ...d, accentColor: e.target.value }))} />
                  <input className="cs-input" value={draft.accentColor} onChange={(e) => setDraft((d) => ({ ...d, accentColor: e.target.value }))} />
                </div>
              </div>
            </div>

            <div className="cs-grid-2">
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">默认品牌字体</span>
                <select className="cs-select" value={draft.fontFamily} onChange={(e) => setDraft((d) => ({ ...d, fontFamily: e.target.value }))}>
                  {SYSTEM_FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">默认水印文字</span>
                <input className="cs-input" value={draft.defaultWatermarkText} onChange={(e) => setDraft((d) => ({ ...d, defaultWatermarkText: e.target.value }))} />
              </label>
            </div>

            <div className="cs-grid-3">
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">微信号</span>
                <input className="cs-input" placeholder="如：BrandWechat" value={draft.wechatId} onChange={(e) => setDraft((d) => ({ ...d, wechatId: e.target.value }))} />
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">联系电话</span>
                <input className="cs-input" placeholder="如：138-0000-8888" value={draft.phone} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} />
              </label>
              <label className="cs-field" style={{ marginBottom: 0 }}>
                <span className="cs-label">展厅/工厂地址</span>
                <input className="cs-input" placeholder="可选" value={draft.address || ''} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} />
              </label>
            </div>

            <div className="cs-grid-2">
              <div className="cs-panel" style={{ padding: 12 }}>
                <div className="cs-label" style={{ marginBottom: 8 }}>品牌 Logo（推荐透明 PNG）</div>
                <div className="cs-row" style={{ gap: 12 }}>
                  {draft.logoDataUrl ? (
                    <img src={draft.logoDataUrl} alt="Brand Logo" style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: 8, border: '1px solid var(--cs-border)', background: '#fff' }} />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: 8, background: 'var(--cs-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="cs-muted">
                      未上传
                    </div>
                  )}
                  <label className="cs-btn cs-btn-sm">
                    <Upload size={13} /> 上传 Logo
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setDraft((d) => ({ ...d, logoDataUrl: '' }));
                        if (f) {
                          const url = await readFileAsDataUrl(f);
                          setDraft((d) => ({ ...d, logoDataUrl: url }));
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="cs-panel" style={{ padding: 12 }}>
                <div className="cs-label" style={{ marginBottom: 8 }}>微信 / 咨询二维码图片</div>
                <div className="cs-row" style={{ gap: 12 }}>
                  {draft.qrCodeDataUrl ? (
                    <img src={draft.qrCodeDataUrl} alt="QR Code" style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: 8, border: '1px solid var(--cs-border)', background: '#fff' }} />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: 8, background: 'var(--cs-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="cs-muted">
                      未上传
                    </div>
                  )}
                  <label className="cs-btn cs-btn-sm">
                    <Upload size={13} /> 上传二维码
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      style={{ display: 'none' }}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const url = await readFileAsDataUrl(f);
                          setDraft((d) => ({ ...d, qrCodeDataUrl: url }));
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
