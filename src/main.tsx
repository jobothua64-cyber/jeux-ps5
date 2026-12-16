import { createRoot } from 'react-dom/client';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';

if (import.meta.env.PROD) registerSW({ immediate: true });
createRoot(document.getElementById('root')!).render(<App />);
