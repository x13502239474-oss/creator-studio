import React from 'react';
import { Download, Share2, Smartphone, X } from 'lucide-react';
import { downloadBlob, shareOrDownloadBlob } from '../utils/file';

export const IOSInstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div className="cs-modal-backdrop" onClick={onClose}>
      <div className="cs-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cs-modal-header">
          <span className="cs-row">
            <Smartphone size={18} color="#1A6BFF" />
            安装「自媒体视觉工坊」到桌面
          </span>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        <div className="cs-modal-body">
          <div className="cs-alert cs-alert-info" style={{ marginBottom: 14 }}>
            安装为桌面应用（PWA）后可全屏运行，首次加载缓存后支持离线编辑封面与批量修图。
          </div>

          <h4 style={{ margin: '0 0 8px' }}>iPhone / iPad（Safari 浏览器）安装步骤</h4>
          <ol style={{ margin: '0 0 16px', paddingLeft: 20, lineHeight: 1.9, color: 'var(--cs-ink-secondary)' }}>
            <li>确保使用系统自带的 <strong>Safari 浏览器</strong> 打开本页面。</li>
            <li>点击屏幕底部工具栏中间的 <strong>「分享」图标</strong>（方框带向上箭头）。</li>
            <li>向下滑动菜单，点击 <strong>「添加到主屏幕」</strong>。</li>
            <li>点击右上角 <strong>「添加」</strong>，即可在手机桌面像原生 App 一样启动。</li>
          </ol>

          <h4 style={{ margin: '0 0 8px' }}>Android / Windows / macOS（Chrome / Edge）</h4>
          <p style={{ margin: 0, color: 'var(--cs-ink-secondary)', lineHeight: 1.7 }}>
            点击浏览器地址栏右侧的「安装应用」图标，或在浏览器菜单中选择「将网页安装为应用 / 添加到主屏幕」。
          </p>
        </div>
        <div className="cs-modal-footer">
          <button className="cs-btn cs-btn-primary" onClick={onClose}>
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
};

export interface ImageSavePreviewData {
  url: string;
  blob: Blob;
  filename: string;
  width?: number;
  height?: number;
}

export const ImageSavePreviewModal: React.FC<{
  data: ImageSavePreviewData | null;
  onClose: () => void;
}> = ({ data, onClose }) => {
  if (!data) return null;
  return (
    <div className="cs-modal-backdrop" onClick={onClose}>
      <div className="cs-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cs-modal-header">
          <span>高清图片已生成</span>
          <button className="cs-btn cs-btn-ghost cs-btn-icon" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        <div className="cs-modal-body" style={{ textAlign: 'center' }}>
          <div className="cs-alert cs-alert-info" style={{ marginBottom: 12, textAlign: 'left' }}>
            iPhone / iPad 用户如无法直接写入相册，请<strong>长按下方图片 → 选择「存储到照片」</strong>，或点击下方「系统分享」按钮保存。
          </div>
          <div
            style={{
              background: 'var(--cs-canvas-stage)',
              padding: 12,
              borderRadius: 8,
              maxHeight: '48vh',
              overflow: 'auto',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <img
              src={data.url}
              alt={data.filename}
              style={{ maxHeight: '44vh', objectFit: 'contain', borderRadius: 4 }}
            />
          </div>
          <div className="cs-muted" style={{ marginTop: 10 }}>
            {data.filename} {data.width && data.height ? `· ${data.width} × ${data.height}px` : ''}
          </div>
        </div>
        <div className="cs-modal-footer">
          <button
            className="cs-btn"
            onClick={() => shareOrDownloadBlob(data.blob, data.filename, true)}
          >
            <Share2 size={15} />
            系统分享 / 存相册
          </button>
          <button
            className="cs-btn cs-btn-primary"
            onClick={() => downloadBlob(data.blob, data.filename)}
          >
            <Download size={15} />
            立即下载文件
          </button>
        </div>
      </div>
    </div>
  );
};
