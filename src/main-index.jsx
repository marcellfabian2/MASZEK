//A főoldal (index.html) belépési pontja: betölti a stíluslapokat és kirajzolja az IndexApp-ot a #root elembe.
import React from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/style/style.css';
import './assets/style/transition.css?page';
import './assets/style/standby.css?page';
import IndexApp from './pages/index/IndexApp.jsx';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <IndexApp />
    </StrictMode>
);
