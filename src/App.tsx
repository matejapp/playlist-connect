import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import PlaylistDetail from "./pages/PlaylistDetail";
import Explore from "./pages/Explore";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/playlists/:id" element={<PlaylistDetail />} />
      <Route path="/p/:id" element={<PlaylistDetail publicMode />} />
    </Routes>
  );
}
