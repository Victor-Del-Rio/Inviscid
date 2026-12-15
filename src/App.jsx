import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Organizations from "./pages/Organizations";
import HomeDashboard from "./pages/HomeDashboard";
import Navigation from "./components/Navigation";
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import Monitor from "./pages/Monitor"; 
import Organizations from "./pages/Organizations"; 
import PublicOrgList from "./pages/PublicOrgList";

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

          <Route element={<PrivateRoute />}>
            <Route path="/dashboard" element={<HomeDashboard />} />
            <Route path="/orgs" element={<Organizations />} />
          </Route>

          <Route path="/orgs/:orgId/monitors/:monitorId" element={<Monitor />} />
          <Route path="/public" element={<PublicOrgList />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
