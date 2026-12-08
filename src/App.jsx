import React from "react";
import "../App.css";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import HomeDashboard from "./pages/HomeDashboard";
import Navigation from "./components/Navigation";
import { AuthProvider } from "../context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import Monitor from "./pages/Monitor"; 
import Organizations from "./pages/Organizations"; 

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <header className="app-nav">
          <Navigation />
        </header>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          <Route path="/dashboard" element={<PrivateRoute />}>
            <Route path="/dashboard" element={<HomeDashboard />} />
          </Route>

          <Route path="/monitor" element={<Monitor />} />
          <Route path="/orgs" element={<Organizations />} />
          <Route path="/monitor" element={<Monitor />} />

        </Routes>
      </div>
    </AuthProvider>
  );
}

export default App;
