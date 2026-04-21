import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import RoutePage from './pages/RoutePage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import AboutPage from './pages/AboutPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"        element={<Home />} />
        <Route path="/route"   element={<RoutePage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/about"   element={<AboutPage />} />
      </Routes>
    </BrowserRouter>
  );
}
