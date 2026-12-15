import { Navigate, Outlet } from "react-router-dom";
import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const PrivateRoute = () => {
  const { currentUser } = useContext(AuthContext);

  if (currentUser) return <Outlet />;

  return <Navigate to="/signin" replace={true} />;
};

export default PrivateRoute;
