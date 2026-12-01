/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/main.jsx
 * Starts React and loads the app.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
