//! This file should be removed at some point


import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { Link, useParams } from "react-router-dom";

function Organizations() {
  const { currentUser } = useContext(AuthContext);

  return (
    <main>
      <h1>Search</h1>
      <p>Search here to find organizations</p>
    </main>
  );
}

export default Organizations;
