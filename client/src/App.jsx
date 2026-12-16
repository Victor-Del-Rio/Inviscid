import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Organizations from "./pages/Organizations";
import Organization from "./pages/Organization";
import HomeDashboard from "./pages/HomeDashboard";
import Navigation from "./components/Navigation";
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import Monitor from "./pages/Monitor";
import Public from "./pages/Public";
import Account from "./pages/Account";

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
            <Route path="/account" element={<Account />} />
            <Route path="/orgs" element={<Organizations />} />
            <Route path="/org/:orgId" element={<Organization />} />
            <Route path="/orgs/:orgId/monitors/:monitorId" element={<Monitor />} />
          </Route>

          <Route
            path="/public/orgs/:orgId/monitors/:monitorId"
            element={<Monitor isPublicFacing={true} />}
          />
          <Route path="/public" element={<Public />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
