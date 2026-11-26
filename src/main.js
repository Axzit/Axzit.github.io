import React from 'https://esm.sh/react@18.3.1';
import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client';
import SandSim from './SandSim.js';

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(SandSim));
