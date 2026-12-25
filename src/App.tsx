import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FolderOpen,
  Grid3x3,
  Home,
  Layers,
  LayoutTemplate,
  Minimize2,
  PenTool,
  RefreshCw,
  ShieldCheck,
  Stamp,
  WifiOff,
} from 'lucide-react';
import type { CoverTemplate, CustomFontRecord, EditorProject, PlatformPreset } from './types/editor';
import type { BrandProfile } from './types/brand';
import type { WatermarkPreset } from './types/batch';
import {
  deleteBrand,
  deleteCustomTemplate,
  deleteProject,
  deleteWatermarkPreset,
  getMeta,
  listBrands,
  listCustomSizes,
  listCustomTemplates,
  listProjects,
  listWatermarkPresets,
  saveBrand,
  saveCustomSize,
  saveCustomTemplate,
  saveProject,
  saveWatermarkPreset,
  setMeta,
} from './storage/db';
import { BUILTIN_TEMPLATES } from './templates';
import { createProjectFromTemplate, makeImage } from './templates/factory';
import { hydrateSavedFonts, importCustomFontFile } from './utils/fonts';
import { readFileAsDataUrl } from './utils/file';
import { uid } from './utils/id';
import { usePWA } from './hooks/usePWA';
import { IOSInstallGuideModal, ImageSavePreviewModal, type ImageSavePreviewData } from './components/CommonModals';
import { HomePage, type AppRoute } from './pages/HomePage';
import { TemplatesPage } from './pages/TemplatesPage';
import { EditorPage } from './pages/EditorPage';
import { BatchToolboxPage } from './pages/BatchToolboxPage';
import { CompressPage } from './pages/CompressPage';
import { CollagePage } from './pages/CollagePage';
import { GridSplitPage } from './pages/GridSplitPage';
import { BrandKitPage } from './pages/BrandKitPage';
import { ProjectsPage } from './pages/ProjectsPage';

interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

const VALID_ROUTES: AppRoute[] = [
  'home',
  'templates',
  'my-templates',
  'editor',
  'batch',
  'compress',
  'collage',
  'grid',
  'projects',
  'brand-kit',
];

function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const clean = window.location.hash.replace(/^#\/?/, '').split('?')[0] as AppRoute;
  return VALID_ROUTES.includes(clean) ? clean : 'home';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [projects, setProjects] = useState<EditorProject[]>([]);
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [watermarkPresets, setWatermarkPresets] = useState<WatermarkPreset[]>([]);
  const [customTemplates, setCustomTemplates] = useState<CoverTemplate[]>([]);
  const [customSizes, setCustomSizes] = useState<PlatformPreset[]>([]);
  const [customFonts, setCustomFonts] = useState<CustomFontRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentTemplateIds, setRecentTemplateIds] = useState<string[]>([]);

  const [activeProject, setActiveProject] = useState<EditorProject>(() =>
    createProjectFromTemplate(BUILTIN_TEMPLATES[0]),
  );
  const [incomingFiles, setIncomingFiles] = useState<{
    target: 'batch' | 'compress' | 'collage' | 'grid' | null;
    files: File[];
  }>({ target: null, files: [] });

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [mobilePreviewData, setMobilePreviewData] = useState<ImageSavePreviewData | null>(null);

  const pwa = usePWA();

  const notify = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const nextHash = next === 'home' ? '#/' : `#/${next}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const loadAllLocalState = useCallback(async () => {
    try {
      const [p, b, w, ct, cs, fonts, favs, recents] = await Promise.all([
        listProjects(),
        listBrands(),
        listWatermarkPresets(),
        listCustomTemplates(),
        listCustomSizes(),
        hydrateSavedFonts(),
        getMeta<string[]>('favoriteTemplates', []),
        getMeta<string[]>('recentTemplates', []),
      ]);
      setProjects(p);
      setBrands(b);
      setWatermarkPresets(w);
      setCustomTemplates(ct);
      setCustomSizes(cs);
      setCustomFonts(fonts);
      setFavoriteIds(favs);
      setRecentTemplateIds(recents);
    } catch {
      // Safe fallback in environments with restricted IndexedDB
    }
  }, []);

  useEffect(() => {
    loadAllLocalState();
  }, [loadAllLocalState]);

  const handleSaveProject = async (proj: EditorProject) => {
    await saveProject(proj);
    setProjects((prev) => {
      const filtered = prev.filter((p) => p.id !== proj.id);
      return [proj, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  };

  const handleRenameProject = async (proj: EditorProject, newName: string) => {
    const updated = { ...proj, name: newName, updatedAt: Date.now() };
    await handleSaveProject(updated);
    if (activeProject.id === proj.id) setActiveProject(updated);
    notify('项目已重命名', 'success');
  };

  const handleDuplicateProject = async (proj: EditorProject) => {
    const copy: EditorProject = {
      ...JSON.parse(JSON.stringify(proj)),
      id: uid('proj'),
      name: `${proj.name} 副本`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await handleSaveProject(copy);
    notify(`已复制项目「${copy.name}」`, 'success');
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    notify('项目已删除', 'info');
  };

  const handleUseTemplate = async (tpl: CoverTemplate) => {
    const proj = createProjectFromTemplate(tpl);
    setActiveProject(proj);
    const nextRecents = [tpl.id, ...recentTemplateIds.filter((x) => x !== tpl.id)].slice(0, 12);
    setRecentTemplateIds(nextRecents);
    setMeta('recentTemplates', nextRecents).catch(() => undefined);
    navigate('editor');
  };

  const handleQuickCreateBlank = () => {
    const blank: EditorProject = {
      id: uid('proj'),
      name: '未命名封面',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      width: 1080,
      height: 1440,
      platformId: 'xhs-3-4',
      background: { type: 'solid', color: '#FFFFFF' },
      layers: [],
    };
    setActiveProject(blank);
    navigate('editor');
  };

  const handleDispatchDroppedFiles = async (
    files: File[],
    target: 'editor' | 'batch' | 'compress' | 'collage' | 'grid',
  ) => {
    if (!files.length) return;
    if (target === 'editor') {
      const dataUrl = await readFileAsDataUrl(files[0]);
      const proj = createProjectFromTemplate(BUILTIN_TEMPLATES[0]);
      proj.name = files[0].name.replace(/\.[^.]+$/, '') + '_封面';
      proj.layers.push(
        makeImage(uid('img'), '导入图片', 90, 480, 900, 620, {
          src: dataUrl,
          borderRadius: 16,
          zIndex: 40,
          role: 'productImage',
        }),
      );
      setActiveProject(proj);
      navigate('editor');
      notify('图片已导入封面编辑器，可直接拖动排版', 'success');
      return;
    }
    setIncomingFiles({ target, files });
    navigate(target);
  };

  const toggleFavoriteTemplate = (id: string) => {
    const next = favoriteIds.includes(id)
      ? favoriteIds.filter((x) => x !== id)
      : [id, ...favoriteIds];
    setFavoriteIds(next);
    setMeta('favoriteTemplates', next).catch(() => undefined);
  };

  const handleImportFont = async (file: File) => {
    try {
      const record = await importCustomFontFile(file);
      setCustomFonts((prev) => [...prev, record]);
      notify(`本地字体「${record.name}」已导入并激活`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : '导入字体失败', 'error');
    }
  };

  const isEditorView = route === 'editor';

  return (
    <div className="cs-app-shell">
      {/* Desktop Left Sidebar (hidden on full-screen editor or mobile) */}
      {!isEditorView && (
        <aside className="cs-sidebar">
          <div className="cs-brand-header" onClick={() => navigate('home')}>
            <div className="cs-brand-mark">CS</div>
            <div>
              <div className="cs-brand-title">自媒体视觉工坊</div>
              <div className="cs-brand-sub">Creator Studio</div>
            </div>
          </div>

          <nav className="cs-nav-list">
            <button className={`cs-nav-item ${route === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
              <Home size={17} /> 首页工作台
            </button>

            <div className="cs-nav-section-label">封面与视觉排版</div>
            <button className={`cs-nav-item ${route === 'templates' ? 'active' : ''}`} onClick={() => navigate('templates')}>
              <LayoutTemplate size={17} /> 50套封面模板
            </button>
            <button className="cs-nav-item" onClick={() => navigate('editor')}>
              <PenTool size={17} /> 自由排版编辑器
            </button>
            <button className={`cs-nav-item ${route === 'collage' ? 'active' : ''}`} onClick={() => navigate('collage')}>
              <Layers size={17} /> 长图与产品详情页
            </button>

            <div className="cs-nav-section-label">批量修图工具箱</div>
            <button className={`cs-nav-item ${route === 'batch' ? 'active' : ''}`} onClick={() => navigate('batch')}>
              <Stamp size={17} /> 批量水印 / 调色 / 改名
            </button>
            <button className={`cs-nav-item ${route === 'compress' ? 'active' : ''}`} onClick={() => navigate('compress')}>
              <Minimize2 size={17} /> 指定体积压缩
            </button>
            <button className={`cs-nav-item ${route === 'grid' ? 'active' : ''}`} onClick={() => navigate('grid')}>
              <Grid3x3 size={17} /> 九宫格切图
            </button>

            <div className="cs-nav-section-label">我的资产与项目</div>
            <button className={`cs-nav-item ${route === 'projects' ? 'active' : ''}`} onClick={() => navigate('projects')}>
              <FolderOpen size={17} /> 本地项目 ({projects.length})
            </button>
            <button className={`cs-nav-item ${route === 'my-templates' ? 'active' : ''}`} onClick={() => navigate('my-templates')}>
              <LayoutTemplate size={17} /> 我的模板 ({customTemplates.length})
            </button>
            <button className={`cs-nav-item ${route === 'brand-kit' ? 'active' : ''}`} onClick={() => navigate('brand-kit')}>
              <ShieldCheck size={17} /> 品牌素材库 ({brands.length})
            </button>
          </nav>

          <div className="cs-sidebar-footer">
            {!pwa.isOnline && (
              <div className="cs-alert cs-alert-warn" style={{ padding: '6px 8px' }}>
                <WifiOff size={14} /> 当前离线运行中
              </div>
            )}
            {pwa.updateAvailable && (
              <button className="cs-btn cs-btn-primary cs-btn-sm" onClick={pwa.applyUpdate}>
                <RefreshCw size={13} /> 发现新版本，点击更新
              </button>
            )}
            {!pwa.isInstalled && (
              <button className="cs-btn cs-btn-soft cs-btn-sm" onClick={pwa.triggerInstall}>
                <Download size={13} /> 安装到桌面 (PWA)
              </button>
            )}
            <div className="cs-privacy-pill">
              <ShieldCheck size={14} /> 100% 本地处理 · 不上传图片
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main className="cs-main-area">
        {/* Mobile Top Header (when not inside full-screen editor) */}
        {!isEditorView && (
          <header className="cs-mobile-topbar">
            <div className="cs-row" onClick={() => navigate('home')}>
              <div className="cs-brand-mark" style={{ width: 28, height: 28, fontSize: 12 }}>
                CS
              </div>
              <strong style={{ fontSize: 15 }}>自媒体视觉工坊</strong>
            </div>
            <div className="cs-row" style={{ gap: 6 }}>
              {!pwa.isOnline && <span className="cs-badge-warn">离线</span>}
              {!pwa.isInstalled && (
                <button className="cs-btn cs-btn-soft cs-btn-sm" onClick={pwa.triggerInstall}>
                  安装桌面版
                </button>
              )}
            </div>
          </header>
        )}

        {/* Active Route View */}
        {route === 'home' && (
          <HomePage
            projects={projects}
            onNavigate={navigate}
            onQuickCreateBlank={handleQuickCreateBlank}
            onOpenProject={(p) => {
              setActiveProject(p);
              navigate('editor');
            }}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onDispatchDroppedFiles={handleDispatchDroppedFiles}
          />
        )}

        {(route === 'templates' || route === 'my-templates') && (
          <TemplatesPage
            customTemplates={customTemplates}
            favoriteIds={favoriteIds}
            recentIds={recentTemplateIds}
            initialScope={route === 'my-templates' ? 'mine' : 'all'}
            onToggleFavorite={toggleFavoriteTemplate}
            onUseTemplate={handleUseTemplate}
            onDeleteCustomTemplate={async (id) => {
              await deleteCustomTemplate(id);
              setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
              notify('已删除自定义模板', 'info');
            }}
          />
        )}

        {route === 'editor' && (
          <EditorPage
            initialProject={activeProject}
            brands={brands}
            customSizes={customSizes}
            customFonts={customFonts}
            onSaveProject={handleSaveProject}
            onSaveAsCustomTemplate={async (tpl) => {
              await saveCustomTemplate(tpl);
              setCustomTemplates((prev) => [tpl, ...prev]);
            }}
            onSaveCustomSize={async (preset) => {
              await saveCustomSize(preset);
              setCustomSizes((prev) => [...prev, preset]);
            }}
            onImportFont={handleImportFont}
            onBack={() => navigate('home')}
            onShowMobilePreview={setMobilePreviewData}
            onNotify={notify}
          />
        )}

        {route === 'batch' && (
          <BatchToolboxPage
            incomingFiles={incomingFiles.target === 'batch' ? incomingFiles.files : undefined}
            onConsumeIncomingFiles={() => setIncomingFiles({ target: null, files: [] })}
            brands={brands}
            watermarkPresets={watermarkPresets}
            onSaveWatermarkPreset={async (preset) => {
              await saveWatermarkPreset(preset);
              setWatermarkPresets((prev) => [preset, ...prev.filter((p) => p.id !== preset.id)]);
            }}
            onDeleteWatermarkPreset={async (id) => {
              await deleteWatermarkPreset(id);
              setWatermarkPresets((prev) => prev.filter((p) => p.id !== id));
            }}
            onNotify={notify}
          />
        )}

        {route === 'compress' && (
          <CompressPage
            incomingFiles={incomingFiles.target === 'compress' ? incomingFiles.files : undefined}
            onConsumeIncomingFiles={() => setIncomingFiles({ target: null, files: [] })}
            onNotify={notify}
          />
        )}

        {route === 'collage' && (
          <CollagePage
            incomingFiles={incomingFiles.target === 'collage' ? incomingFiles.files : undefined}
            onConsumeIncomingFiles={() => setIncomingFiles({ target: null, files: [] })}
            brands={brands}
            onNotify={notify}
          />
        )}

        {route === 'grid' && (
          <GridSplitPage
            incomingFiles={incomingFiles.target === 'grid' ? incomingFiles.files : undefined}
            onConsumeIncomingFiles={() => setIncomingFiles({ target: null, files: [] })}
            onNotify={notify}
          />
        )}

        {route === 'brand-kit' && (
          <BrandKitPage
            brands={brands}
            onSaveBrand={async (b) => {
              await saveBrand(b);
              setBrands((prev) => [b, ...prev.filter((x) => x.id !== b.id)]);
            }}
            onDeleteBrand={async (id) => {
              await deleteBrand(id);
              setBrands((prev) => prev.filter((x) => x.id !== id));
              notify('品牌方案已删除', 'info');
            }}
            onNotify={notify}
          />
        )}

        {route === 'projects' && (
          <ProjectsPage
            projects={projects}
            onOpenProject={(p) => {
              setActiveProject(p);
              navigate('editor');
            }}
            onSaveProject={handleSaveProject}
            onRenameProject={handleRenameProject}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onReloadAll={loadAllLocalState}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom 5-Tab Navigation: 首页 / 封面 / 工具箱 / 项目 / 素材 */}
      {!isEditorView && (
        <nav className="cs-mobile-bottom-nav" aria-label="移动端主导航">
          <button className={`cs-mobile-nav-btn ${route === 'home' ? 'active' : ''}`} onClick={() => navigate('home')}>
            <Home size={19} />
            <span>首页</span>
          </button>
          <button
            className={`cs-mobile-nav-btn ${route === 'templates' || route === 'my-templates' ? 'active' : ''}`}
            onClick={() => navigate('templates')}
          >
            <LayoutTemplate size={19} />
            <span>封面</span>
          </button>
          <button
            className={`cs-mobile-nav-btn ${['batch', 'compress', 'collage', 'grid'].includes(route) ? 'active' : ''}`}
            onClick={() => navigate('batch')}
          >
            <Stamp size={19} />
            <span>工具箱</span>
          </button>
          <button className={`cs-mobile-nav-btn ${route === 'projects' ? 'active' : ''}`} onClick={() => navigate('projects')}>
            <FolderOpen size={19} />
            <span>项目</span>
          </button>
          <button className={`cs-mobile-nav-btn ${route === 'brand-kit' ? 'active' : ''}`} onClick={() => navigate('brand-kit')}>
            <ShieldCheck size={19} />
            <span>素材</span>
          </button>
        </nav>
      )}

      {/* Global Modals & Toasts */}
      <IOSInstallGuideModal open={pwa.showIOSGuide} onClose={() => pwa.setShowIOSGuide(false)} />
      <ImageSavePreviewModal
        data={mobilePreviewData}
        onClose={() => {
          if (mobilePreviewData?.url) URL.revokeObjectURL(mobilePreviewData.url);
          setMobilePreviewData(null);
        }}
      />

      {toasts.length > 0 && (
        <div className="cs-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`cs-toast ${t.type === 'success' ? 'cs-toast-success' : t.type === 'error' ? 'cs-toast-error' : ''}`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
