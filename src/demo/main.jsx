import React from 'react';
import ReactDOM from 'react-dom/client';
import Demo from './Demo';
import '../i18n';
import './demo.css';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <Demo />
    </React.StrictMode>,
);
