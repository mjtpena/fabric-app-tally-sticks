import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { CargoManifestPage } from './pages/CargoManifestPage';
import { HarbourMasterPage } from './pages/HarbourMasterPage';
import { HomePage } from './pages/HomePage';
import { PostVoyageReportPage } from './pages/PostVoyageReportPage';
import { ReforecastPage } from './pages/ReforecastPage';
import { SurveyPage } from './pages/SurveyPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/survey" element={<SurveyPage />} />
      <Route path="/manifest" element={<CargoManifestPage />} />
      <Route path="/harbour" element={<HarbourMasterPage />} />
      <Route path="/reforecast" element={<ReforecastPage />} />
      <Route path="/report" element={<PostVoyageReportPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
