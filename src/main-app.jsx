//A felhasználói felület (app/index.html) belépési pontja: betölti a stíluslapokat és kirajzolja az App-ot a #root elembe
import { createRoot } from 'react-dom/client';
import App from './app/App.jsx';
import { AppProvider } from './app/store.jsx';
import './app/styles/base.css';
import './app/styles/shell.css';
import './app/styles/pages.css';

createRoot(document.getElementById('root')).render(
  <AppProvider>
    <App />
  </AppProvider>
);
