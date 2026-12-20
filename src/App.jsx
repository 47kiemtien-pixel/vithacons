import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import './App.css'
import Header from './components/Header'
import Footer from './components/Footer'
import SocialSidebar from './components/SocialSidebar'

// Pages
import Home from './pages/Home'
import DesignConstruction from './pages/DesignConstruction'
import SteelBuildings from './pages/SteelBuildings'
import CivilConstruction from './pages/CivilConstruction'
import ElevatorServices from './pages/ElevatorServices'
import TuyenDung from './pages/TuyenDung'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import ProjectPickleballKm110 from './pages/ProjectPickleballKm110'
import ProjectNhaKhoMienNam from './pages/ProjectNhaKhoMienNam'
import ProjectNha5x23 from './pages/ProjectNha5x23'
import ProtectedRoute from './components/ProtectedRoute'

// Scroll To Top Component
const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
};

// Reveal Animation Hook
const useRevealOnScroll = () => {
    const location = useLocation();
    useEffect(() => {
        const observerOptions = { threshold: 0.15 };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                }
            });
        }, observerOptions);

        const revealElements = document.querySelectorAll('.reveal');
        revealElements.forEach(el => observer.observe(el));

        return () => observer.disconnect();
    }, [location]);
};

const AppContent = () => {
    const { pathname } = useLocation();
    const isProjectPortal = pathname.startsWith('/du-an/');
    useRevealOnScroll();
    return (
        <div className="app-wrapper">
            <ScrollToTop />
            {!isProjectPortal && <Header />}
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/thiet-ke-thi-cong" element={<DesignConstruction />} />
                <Route path="/nha-thep-tien-che" element={<SteelBuildings />} />
                <Route path="/xay-dung-dan-dung" element={<CivilConstruction />} />
                <Route path="/thang-may" element={<ElevatorServices />} />
                <Route path="/tuyen-dung" element={<TuyenDung />} />

                {/* Client Project 3D Tracking Portals */}
                <Route path="/du-an/pickleball-km110/*" element={<ProjectPickleballKm110 />} />
                <Route path="/du-an/nha-kho-4x40-mien-nam/*" element={<ProjectNhaKhoMienNam />} />
                <Route path="/du-an/nha-o-kinh-doanh-5x23m/*" element={<ProjectNha5x23 />} />

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={
                    <ProtectedRoute>
                        <AdminDashboard />
                    </ProtectedRoute>
                } />
            </Routes>
            {!isProjectPortal && <Footer />}
            {!isProjectPortal && <SocialSidebar />}
        </div>
    );
};

function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    )
}

export default App
