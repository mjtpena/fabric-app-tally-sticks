import type { ReactNode } from 'react';
import { Anchor, Compass, FileSpreadsheet, FileText, Info, Ruler, TrendingUp } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const ICONS: Record<string, ReactNode> = {
  '/': <Ruler className="size-4" />,
  '/survey': <Compass className="size-4" />,
  '/manifest': <FileSpreadsheet className="size-4" />,
  '/harbour': <Anchor className="size-4" />,
  '/reforecast': <TrendingUp className="size-4" />,
  '/report': <FileText className="size-4" />,
  '/about': <Info className="size-4" />,
};

mountApp(
  {
    ...config,
    nav: config.nav.map((item) => ({ ...item, icon: ICONS[item.to] })),
  },
  <App />,
);
