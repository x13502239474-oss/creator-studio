import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Heart, Search, Sparkles, Star, Trash2 } from 'lucide-react';
import type { CoverTemplate, TemplateCategory } from '../types/editor';
import { BUILTIN_TEMPLATES, TEMPLATE_CATEGORIES, getRealTemplateThumbnail } from '../templates';

interface TemplateCardProps {
  template: CoverTemplate;
  isFavorite: boolean;
  isCustom?: boolean;
  onToggleFavorite: (id: string) => void;
  onUse: (template: CoverTemplate) => void;
  onDeleteCustom?: (id: string) => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  isFavorite,
  isCustom,
  onToggleFavorite,
  onUse,
  onDeleteCustom,
}) => {
  const [thumb, setThumb] = useState<string>(template.thumbnail || '');

  useEffect(() => {
    let active = true;
    getRealTemplateThumbnail(template)
      .then((url) => {
        if (active) setThumb(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [template]);

  return (
    <div className="cs-template-card">
      <div className="cs-template-thumb-wrap" onClick={() => onUse(template)} style={{ cursor: 'pointer' }}>
        {thumb ? (
          <img src={thumb} alt={template.name} loading="lazy" />
        ) : (
          <div className="cs-muted">正在实时渲染预览...</div>
        )}
        <button
          className="cs-btn cs-btn-icon"
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            width: 30,
            height: 30,
            minHeight: 30,
            background: 'rgba(255,255,255,0.92)',
          }}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(template.id);
          }}
          title={isFavorite ? '取消收藏' : '收藏模板'}
        >
          <Heart size={14} fill={isFavorite ? '#DC2626' : 'none'} color={isFavorite ? '#DC2626' : '#475569'} />
        </button>
      </div>
      <div className="cs-template-info">
        <div className="cs-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {template.name}
          </div>
          {isCustom && onDeleteCustom && (
            <button
              className="cs-btn cs-btn-ghost cs-btn-sm"
              style={{ padding: 3, minHeight: 22 }}
              onClick={() => onDeleteCustom(template.id)}
              title="删除自定义模板"
            >
              <Trash2 size={13} color="#DC2626" />
            </button>
          )}
        </div>
        <div className="cs-row-wrap" style={{ gap: 4 }}>
          <span className="cs-chip cs-chip-primary">{template.platform}</span>
          <span className="cs-chip">{template.styleTag}</span>
          <span className="cs-chip">
            {template.width}×{template.height}
          </span>
        </div>
        <button
          className="cs-btn cs-btn-primary cs-btn-sm"
          style={{ width: '100%', marginTop: 4 }}
          onClick={() => onUse(template)}
        >
          一键使用此模板
        </button>
      </div>
    </div>
  );
};

interface TemplatesPageProps {
  customTemplates: CoverTemplate[];
  favoriteIds: string[];
  recentIds: string[];
  onToggleFavorite: (id: string) => void;
  onUseTemplate: (template: CoverTemplate) => void;
  onDeleteCustomTemplate: (id: string) => void;
  initialScope?: 'all' | 'mine' | 'favorites' | 'recent';
}

export const TemplatesPage: React.FC<TemplatesPageProps> = ({
  customTemplates,
  favoriteIds,
  recentIds,
  onToggleFavorite,
  onUseTemplate,
  onDeleteCustomTemplate,
  initialScope = 'all',
}) => {
  const [scope, setScope] = useState<'all' | 'favorites' | 'recent' | 'mine'>(initialScope);
  const [category, setCategory] = useState<TemplateCategory | 'all'>('all');
  const [platform, setPlatform] = useState<string>('全部');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    setScope(initialScope);
  }, [initialScope]);

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILTIN_TEMPLATES],
    [customTemplates],
  );

  const platforms = useMemo(() => {
    const set = new Set<string>(['全部']);
    allTemplates.forEach((t) => set.add(t.platform));
    return Array.from(set);
  }, [allTemplates]);

  const filtered = useMemo(() => {
    let list = scope === 'mine' ? customTemplates : allTemplates;
    if (scope === 'favorites') {
      list = allTemplates.filter((t) => favoriteIds.includes(t.id));
    } else if (scope === 'recent') {
      list = recentIds
        .map((id) => allTemplates.find((t) => t.id === id))
        .filter((t): t is CoverTemplate => Boolean(t));
    }

    if (category !== 'all' && scope !== 'mine') {
      list = list.filter((t) => t.category === category);
    }
    if (platform !== '全部') {
      list = list.filter((t) => t.platform === platform);
    }
    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(kw) ||
          t.styleTag.toLowerCase().includes(kw) ||
          t.platform.toLowerCase().includes(kw) ||
          t.categoryLabel.toLowerCase().includes(kw) ||
          t.tags.some((tag) => tag.toLowerCase().includes(kw)),
      );
    }
    return list;
  }, [scope, customTemplates, allTemplates, favoriteIds, recentIds, category, platform, keyword]);

  return (
    <div className="cs-page-scroll">
      <div className="cs-container">
        <div className="cs-section-header">
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={20} color="#1A6BFF" />
              爆款封面模板中心
            </h1>
            <div className="cs-muted" style={{ marginTop: 4 }}>
              内置 50 套真实多图层可编辑原创排版（所有缩略图均由画布实时渲染生成），支持自由修改全部文字、底图与配色。
            </div>
          </div>

          <div className="cs-row" style={{ minWidth: 240 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cs-ink-muted)' }}
              />
              <input
                className="cs-input"
                style={{ paddingLeft: 32 }}
                placeholder="搜索模板名、风格、行业关键词..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Scope Tabs */}
        <div className="cs-panel" style={{ marginBottom: 16, padding: 14 }}>
          <div className="cs-row-wrap" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="cs-tabs">
              <button className={`cs-tab-btn ${scope === 'all' ? 'active' : ''}`} onClick={() => setScope('all')}>
                全部模板 ({allTemplates.length})
              </button>
              <button className={`cs-tab-btn ${scope === 'favorites' ? 'active' : ''}`} onClick={() => setScope('favorites')}>
                <Heart size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                我的收藏 ({favoriteIds.length})
              </button>
              <button className={`cs-tab-btn ${scope === 'recent' ? 'active' : ''}`} onClick={() => setScope('recent')}>
                <Clock size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                最近使用 ({recentIds.length})
              </button>
              <button className={`cs-tab-btn ${scope === 'mine' ? 'active' : ''}`} onClick={() => setScope('mine')}>
                <Star size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                我保存的模板 ({customTemplates.length})
              </button>
            </div>

            <div className="cs-row">
              <span className="cs-muted">适配平台：</span>
              <select className="cs-select" style={{ width: 'auto' }} value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {scope !== 'mine' && (
            <div className="cs-row-wrap" style={{ gap: 6 }}>
              {TEMPLATE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  className={`cs-btn cs-btn-sm ${category === cat.id ? 'cs-btn-soft' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.label} ({cat.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="cs-panel" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>未找到符合条件的封面模板</div>
            <div className="cs-muted" style={{ marginBottom: 14 }}>
              {scope === 'mine'
                ? '在封面编辑器中点击“存为模板”，即可将你的专属排版沉淀到这里复用。'
                : '尝试切换分类、平台或清空搜索关键词。'}
            </div>
            <button
              className="cs-btn cs-btn-primary"
              onClick={() => {
                setScope('all');
                setCategory('all');
                setPlatform('全部');
                setKeyword('');
              }}
            >
              查看全部 50 套内置模板
            </button>
          </div>
        ) : (
          <div className="cs-template-grid">
            {filtered.map((tpl) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                isFavorite={favoriteIds.includes(tpl.id)}
                isCustom={customTemplates.some((c) => c.id === tpl.id)}
                onToggleFavorite={onToggleFavorite}
                onUse={onUseTemplate}
                onDeleteCustom={onDeleteCustomTemplate}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
