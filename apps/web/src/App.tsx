import { Admin } from "./admin/Admin";
import { History } from "./bookings/History";
import { Discovery } from "./events/Discovery";
import { useEffect, useState } from "react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Compass, Ticket, SlidersHorizontal, LogOut } from "lucide-react";
import { AuthPage, Brand } from "./auth/AuthPage";
import { readSession, saveSession, type Session } from "./lib/api";
export default function App() {
  const [session, setSession] = useState(readSession);
  const [expired, setExpired] = useState(false);
  const query = useQueryClient(),
    navigate = useNavigate(),
    location = useLocation();
  useEffect(() => {
    function expire() {
      saveSession(null);
      setSession(null);
      query.clear();
      setExpired(true);
    }
    window.addEventListener("foyer:expired", expire);
    return () => window.removeEventListener("foyer:expired", expire);
  }, [query]);
  function signIn(next: Session) {
    saveSession(next);
    setSession(next);
    setExpired(false);
  }
  if (!session) {
    return (
      <Routes>
        {["login", "register"].map((page) => (
          <Route
            key={page}
            path={"/" + page}
            element={
              <AuthPage
                key={page}
                registering={page === "register"}
                onSuccess={signIn}
                expired={expired}
              />
            }
          />
        ))}
        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
              state={{ from: location.pathname, search: location.search }}
            />
          }
        />
      </Routes>
    );
  }
  if (["/login", "/register"].includes(location.pathname)) {
    const destination = location.state?.from;
    return (
      <Navigate
        replace
        to={
          ["/events", "/bookings", "/admin"].includes(destination)
            ? { pathname: destination, search: location.state?.search || "" }
            : "/events"
        }
      />
    );
  }
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="nav-wrap">
          <NavLink aria-label="Foyer home" to="/events" className="home-link">
            <Brand />
          </NavLink>
          <nav aria-label="Main navigation">
            <NavLink to="/events">
              <Compass />
              Discover
            </NavLink>
            <NavLink to="/bookings">
              <Ticket />
              My bookings
            </NavLink>
            {session.user.role === "ADMIN" && (
              <NavLink to="/admin">
                <SlidersHorizontal />
                Manage events
              </NavLink>
            )}
          </nav>
          <button
            className="signout"
            onClick={() => {
              saveSession(null);
              setSession(null);
              setExpired(false);
              query.clear();
              navigate("/login", { replace: true });
            }}
            aria-label="Sign out"
          >
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </header>
      <main id="main" className="content">
        <Routes>
          <Route
            path="/events"
            element={
              <Discovery token={session.token} userId={session.user.id} />
            }
          />
          <Route
            path="/bookings"
            element={<History token={session.token} userId={session.user.id} />}
          />
          {session.user.role === "ADMIN" && (
            <Route path="/admin" element={<Admin token={session.token} />} />
          )}
          <Route path="*" element={<Navigate replace to="/events" />} />
        </Routes>
      </main>
    </>
  );
}
