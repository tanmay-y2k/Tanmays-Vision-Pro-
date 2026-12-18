import React from 'react';
import { AppId } from '../core/store';

export interface AppComponentProps {
  windowId: string;
  focused: boolean;
}

export interface AppMeta {
  id: AppId;
  component: React.LazyExoticComponent<React.ComponentType<AppComponentProps>>;
}

const LazyBrowser = React.lazy(() => import('../apps/browser/BrowserApp'));
const LazyPaint = React.lazy(() => import('../apps/paint/PaintApp'));
const LazyVideo = React.lazy(() => import('../apps/video/VideoApp'));
const LazyNotes = React.lazy(() => import('../apps/notes/NotesApp'));
const LazyGames = React.lazy(() => import('../apps/games/GamesApp'));
const LazyCamera = React.lazy(() => import('../apps/camera/CameraApp'));
const LazyGallery = React.lazy(() => import('../apps/gallery/GalleryApp'));
const LazyClock = React.lazy(() => import('../apps/clock/ClockApp'));
const LazySettings = React.lazy(() => import('../apps/settings/SettingsApp'));

export const APP_REGISTRY: AppMeta[] = [
  { id: 'browser', component: LazyBrowser },
  { id: 'paint', component: LazyPaint },
  { id: 'video', component: LazyVideo },
  { id: 'notes', component: LazyNotes },
  { id: 'games', component: LazyGames },
  { id: 'camera', component: LazyCamera },
  { id: 'gallery', component: LazyGallery },
  { id: 'clock', component: LazyClock },
  { id: 'settings', component: LazySettings },
];

export function getAppComponent(
  id: AppId
): React.LazyExoticComponent<React.ComponentType<AppComponentProps>> {
  return APP_REGISTRY.find((a) => a.id === id)?.component ?? LazySettings;
}
