import './styles/base.css';
import { t } from './i18n/index.js';
import { firebaseConfig, isConfigured, LIVE_PROJECT_ID } from './firebase/config.js';

const root = document.getElementById('app');
const configured = isConfigured();
const isLive = firebaseConfig.projectId === LIVE_PROJECT_ID;

root.innerHTML = `
  <main class="beta">
    <h1>${t('beta.title')}</h1>
    <p class="muted">${t('beta.note')}</p>
    <p>${configured ? `${t('beta.firebaseOk')}: <code>${firebaseConfig.projectId}</code>` : t('beta.noFirebase')}</p>
    ${isLive ? `<p class="warn">${t('beta.liveWarning')}</p>` : ''}
  </main>
`;
