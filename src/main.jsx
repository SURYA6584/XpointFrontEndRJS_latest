import { Buffer } from 'buffer';

window.Buffer = Buffer;

import process from 'process';
window.process = process;

import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import { WebSocketProvider } from './Components/websocketProvider.jsx';
import { ShopProvider } from './Components/shopContextApi.jsx';

createRoot(document.getElementById('root')).render(
    <WebSocketProvider>
      <ShopProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      </ShopProvider>
    </WebSocketProvider>
)


 
