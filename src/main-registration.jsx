//A belépés/regisztráció oldal (registration.html) belépési pontja: betölti a stíluslapokat és kirajzolja a RegistrationApp-ot a #root elembe.
import React from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/style/registration.css';
import './assets/style/transition.css?reg';
import './assets/style/standby.css?reg';
import RegistrationApp from './pages/registration/RegistrationApp.jsx';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <RegistrationApp />
    </StrictMode>
);
