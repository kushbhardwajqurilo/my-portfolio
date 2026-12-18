
import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import About from "./pages/About";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Contact from "./pages/Contact";
import Admin from "./admin/Admin";
import {resolvePortfolioBase} from "./chatbot/api.mjs";

export default function App() {
  // Track website visitors
  useEffect(() => {
    if(window.location.pathname.startsWith("/admin"))return;
    const trackVisitor = async () => {
      try {
        const base=resolvePortfolioBase(import.meta.env.VITE_CHATBOT_API_URL,import.meta.env.DEV);
        if(!base)return;
        await fetch(
          base+"/visitor/track-visitor",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );
      } catch (err) {
        console.error("Visitor tracking unavailable");
      }
    };

    trackVisitor();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin/chatbot" element={<Admin />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:slug" element={<ProjectDetail />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:slug" element={<BlogPost />} />
          <Route path="contact" element={<Contact />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
