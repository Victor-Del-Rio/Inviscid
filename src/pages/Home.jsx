import { useNavigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const Home = () => {
  const navigate = useNavigate();
  const { currentUser } = useContext(AuthContext);

  const handleGetStarted = () => {
    if (currentUser) navigate("/dashboard");
    else navigate("/signup");
  };
  return (
    <main className="home">
      <span className="badge">Inviscid</span>
      <h1>Your website's health at a glance</h1>
      <p>
        Monitor uptime, track performance, and know when something goes wrong.
      </p>
      <button className="cta" onClick={handleGetStarted}>
        Get Started
      </button>
    </main>
  );
};
export default Home;
