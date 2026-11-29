import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { applyOverrides } from './data.js';
import { legacyHashToPath } from './routes.js';
import { loadGA } from './analytics.js';
import './styles.css';
import './labs.css';

// Eski #hash bağlantılarını yeni adreslere taşı (paylaşılmış linkler bozulmasın)
const legacy = legacyHashToPath(location.hash);
if (legacy) history.replaceState(null, '', legacy);

applyOverrides();
loadGA();

createRoot(document.getElementById('root')).render(<App />);
