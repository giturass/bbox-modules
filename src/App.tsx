import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { openModuleDetail } from './components/DetailModalStore';
import { Layout } from './components/Layout';
import { CollectionPage } from './pages/CollectionPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HelpPage } from './pages/HelpPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RulesPage } from './pages/RulesPage';
import { UpdatesPage } from './pages/UpdatesPage';
import { ValidatorPage } from './pages/ValidatorPage';

function ModulePermalinkRedirect() {
  const { slug } = useParams();
  useEffect(() => {
    if (slug) openModuleDetail(slug);
  }, [slug]);
  return <Navigate to="/discover" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="discover" element={<DiscoverPage />} />
          <Route path="collection" element={<CollectionPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="rules" element={<RulesPage />} />
          <Route path="validator" element={<ValidatorPage />} />
          <Route path="updates" element={<UpdatesPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="privacy" element={<HelpPage privacy />} />
          <Route path="about" element={<Navigate to="/" replace />} />
          <Route path="modules/:slug" element={<ModulePermalinkRedirect />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
