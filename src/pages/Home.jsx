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
    <main className="mx-auto w-full px-[24px] py-[100px]">
      <span className="font-bold tracking-[0.08em] text-[#67e8f9]">
        Inviscid
      </span>
      <h1>Your website's health at a glance</h1>
      <p>
        Monitor uptime, track performance, and know when something goes wrong.
      </p>
      <button
        className="rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df]"
        onClick={handleGetStarted}
      >
        Get Started
      </button>
    </main>
  );
};
export default Home;
