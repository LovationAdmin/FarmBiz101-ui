import '@fontsource-variable/bricolage-grotesque';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { I18nProvider, detectLang } from './i18n';
import { SessionProvider } from './lib/session';
import './index.css';

document.documentElement.lang = detectLang();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <SessionProvider>
        <BrowserRouter>
          <App />
          <Toaster position="top-center" offset="calc(8px + env(safe-area-inset-top, 0px))" richColors closeButton={false} duration={2000} toastOptions={{ style: { fontSize: '15px' } }} />
        </BrowserRouter>
      </SessionProvider>
    </I18nProvider>
  </StrictMode>,
);
