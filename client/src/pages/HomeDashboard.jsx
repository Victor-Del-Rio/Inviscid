import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

function HomeDashboard() {
  const { currentUser } = useContext(AuthContext);

  return (
    <main>
      <h1>Welcome, {currentUser.displayName}</h1>
      <p>Email: {currentUser.email}</p>
    </main>
  );
}

export default HomeDashboard;
