import { lazy, Suspense, useState, useEffect, useCallback } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Home from "./pages/Home.jsx";
import ListSkeleton from "./components/Skeleton.jsx";

// Every page except Home is its own small file that is downloaded the first time it is opened
// (and pre-loaded quietly in the background right after the home page shows).
const loadBrowse = () => import("./pages/Browse.jsx");
const loadAuth = () => import("./pages/Auth.jsx");
const loadInfo = () => import("./pages/Info.jsx");
const loadAccount = () => import("./pages/Account.jsx");
const loadPost = () => import("./pages/PostRequest.jsx");
const loadDetails = () => import("./pages/RequestDetails.jsx");
const loadChat = () => import("./pages/Chat.jsx");
const Browse = lazy(loadBrowse);
const Login = lazy(() => loadAuth().then((m) => ({ default: m.Login })));
const Register = lazy(() => loadAuth().then((m) => ({ default: m.Register })));
const HowItWorks = lazy(() => loadInfo().then((m) => ({ default: m.HowItWorks })));
const Safety = lazy(() => loadInfo().then((m) => ({ default: m.Safety })));
const FAQ = lazy(() => loadInfo().then((m) => ({ default: m.FAQ })));
const Terms = lazy(() => loadInfo().then((m) => ({ default: m.Terms })));
const Privacy = lazy(() => loadInfo().then((m) => ({ default: m.Privacy })));
const Profile = lazy(() => loadAccount().then((m) => ({ default: m.Profile })));
const Wallet = lazy(() => loadAccount().then((m) => ({ default: m.Wallet })));
const PostRequest = lazy(loadPost);
const RequestDetails = lazy(loadDetails);
const Chat = lazy(loadChat);
const Contact = lazy(() => import("./pages/Contact.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const Admin = lazy(() => import("./pages/Admin.jsx"));
const idle = (fn) => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500));
import { chat } from "./chat/socket.js";
import { trackView } from "./data/track.js";
import { api } from "./data/api.js";
import { prefetchRequests, onAuthChange, BROWSE_LIMIT } from "./data/queries.js";

const HINT = "cht_user_hint"; // only a UI hint so the navbar paints instantly; the server cookie is the real login
const readHint = () => { try { return JSON.parse(localStorage.getItem(HINT)); } catch { return null; } };

function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

export default function App() {
  const [user, setUserRaw] = useState(readHint);
  const setUser = useCallback((u) => {
    setUserRaw(u);
    try { u ? localStorage.setItem(HINT, JSON.stringify(u)) : localStorage.removeItem(HINT); } catch {}
  }, []);
  useEffect(() => { idle(() => { loadBrowse(); loadAuth(); loadDetails(); }); }, []);
  useEffect(() => {
    const hadHint = !!readHint();
    prefetchRequests({ limit: BROWSE_LIMIT }); // pages open instantly
    prefetchRequests({ limit: 5 });
    api.get("/auth/me").then((d) => { setUser(d.user); if (!d.user && hadHint) onAuthChange(); }).catch(() => {});
    const expired = () => { setUser(null); onAuthChange(); };
    window.addEventListener("cht:unauthorized", expired);
    return () => window.removeEventListener("cht:unauthorized", expired);
  }, [setUser]);
  const { pathname } = useLocation();
  useEffect(() => { if (user?.id) chat.start(user.id); else chat.stop(); }, [user?.id]); // live chat connection
  useEffect(() => { trackView(pathname); }, [pathname]);
  const isAdmin = pathname.startsWith("/admin");
  const guard = (el) => (user && !user.photo ? <Navigate to="/profile" replace /> : el); // photo is mandatory
  return (
    <ErrorBoundary resetKey={pathname}>
      <div className="d-flex flex-column min-vh-100">
        <ScrollTop />
        {!isAdmin && <Navbar user={user} setUser={setUser} />}
        <main className="flex-grow-1">
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<div className="container my-4"><ListSkeleton /></div>}>
            <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={user ? <Navigate to="/profile" replace /> : <Login setUser={setUser} />} />
            <Route path="/register" element={user ? <Navigate to="/profile" replace /> : <Register setUser={setUser} />} />
            <Route path="/post" element={guard(<PostRequest user={user} />)} />
            <Route path="/browse" element={<Browse user={user} />} />
            <Route path="/request/:id" element={guard(<RequestDetails user={user} />)} />
            <Route path="/profile" element={<Profile user={user} setUser={setUser} />} />
            <Route path="/wallet" element={guard(<Wallet user={user} />)} />
            <Route path="/chat" element={guard(<Chat user={user} />)} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
        {!isAdmin && <Footer />}
      </div>
    </ErrorBoundary>
  );
}
