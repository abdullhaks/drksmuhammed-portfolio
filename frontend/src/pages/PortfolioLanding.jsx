import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '../components/Hero';
import About from '../components/About';
import Publications from '../components/Publications';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import { FloatingElements } from '../sharedComponents/FloatingElement';
import { HeaderBar } from '../components/HeaderBar';
import api from '../lib/api';

const PortfolioLanding = () => {
  const [activeSection, setActiveSection] = useState('hero');
  const location = useLocation();

  useEffect(() => {
    const trackVisitor = async () => {
      try {
        await api.post('/analytics/track', {
          path: '/',
          event: 'page_view',
        });
      } catch (e) {
        console.error('Failed to track visitor page view:', e);
      }
    };
    trackVisitor();
  }, []);

  useEffect(() => {
    // If there is a hash in the URL (e.g. #about), scroll to that element
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: 'smooth' });
          setActiveSection(id);
        }, 100);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location]);

  useEffect(() => {
    const handleScroll = () => {
      const sections = ['hero', 'about', 'publications', 'contact'];
      const scrollPosition = window.scrollY + 200;
      
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element && element.offsetTop <= scrollPosition && element.offsetTop + element.offsetHeight > scrollPosition) {
          setActiveSection(section);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen font-sans relative overflow-x-hidden">
      <FloatingElements />
      <HeaderBar activeSection={activeSection} setActiveSection={setActiveSection} />
      <Hero activeSection={activeSection} setActiveSection={setActiveSection}/>
      <About />
      <Publications />
      <Contact />
      <Footer />
    </div>
  );
};

export default PortfolioLanding;
