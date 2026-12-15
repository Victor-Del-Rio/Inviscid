import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Organizations from "./pages/Organizations";
import HomeDashboard from "./pages/HomeDashboard";
import Navigation from "./components/Navigation";
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
function App() {
  return (
    <AuthProvider>
      <div className="App">
        <header className="bg-[#111f3d] px-10 py-5">
          <Navigation />
        </header>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          <Route path="/dashboard" element={<PrivateRoute />}>
            <Route path="/dashboard" element={<HomeDashboard />} />
          </Route>

          <Route path="/orgs" element={<Organizations />} />
          <Route path="/orgs/:orgId/monitors" element={<Organizations />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
