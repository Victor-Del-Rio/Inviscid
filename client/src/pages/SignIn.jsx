import { useContext, useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { getAuth } from "firebase/auth";

import {
  doSignInWithEmailAndPassword,
  doPasswordReset,
  doSignOut
} from "../firebase/FirebaseFunctions";

function SignIn() {
  const { currentUser } = useContext(AuthContext);
  const [error, setError] = useState("");
  const [sessionCreated, setSessionCreated] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      if (currentUser) {
        try {
          const response = await fetch("/api/auth/me", {
            credentials: "include",
          });

          if (response.ok) {
            const data = await response.json();

            if (data.user.uid === currentUser.uid) {
              setSessionCreated(true);
            }
          }
        } catch {
          setError("Unable to verify your session.");
        }
      }
    };

    checkSession();
  }, [currentUser]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    let { email, password } = event.target.elements;

    try {
      await doSignInWithEmailAndPassword(email.value, password.value);

      // The following is expected by the backend but didn't originally happen.
      const user = getAuth().currentUser;
      if (!user) {
        throw "Unable to retrieve Firebase user";
      }

      const idToken = await user.getIdToken();

      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idToken }),
      });

      if (!response.ok) {
        throw "Failed to create backend session.";
      }

      setSessionCreated(true);
    } catch (error) {
      console.error("Login/session error:", error);
      await doSignOut();
      setError("Either your email or password was incorrect.");
    }
  };

  const passwordReset = async (event) => {
    event.preventDefault();
    setError("");
    let email = document.getElementById("email").value.trim();
    if (email) {
      try {
        await doPasswordReset(email);
        alert(
          "If you have an account with us, you will receive an email to reset your password.",
        );
      } catch (e) {
        setError("Unable to send password reset email.");
      }
    } else {
      alert(
        "Please enter an email address below before you click the forgot password link.",
      );
    }
  };
  if (currentUser && sessionCreated) {
    return <Navigate to="/dashboard" replace={true} />;
  }
  return (
    <main>
      <h1>Sign In</h1>

      {error && (
        <p className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto w-[300px]">
          {error}
        </p>
      )}

      <form
        className="flex flex-col items-center mx-auto w-[300px] gap-[20px] rounded-lg border border-[gray] bg-[#111f3d] p-[20px]"
        onSubmit={handleLogin}
      >
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">Email</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            name="email"
            id="email"
            type="email"
            placeholder="Email"
            required
          />
        </label>
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">Password</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            name="password"
            type="password"
            placeholder="Password"
            required
          />
        </label>
        <button
          className="w-[250px] rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df]"
          type="submit"
        >
          Sign In
        </button>
        <button
          type="button"
          className="w-[250px] rounded-lg border-none bg-[#111f3d] p-[8px] text-[#67e8f9]"
          onClick={passwordReset}
        >
          Forgot Password?
        </button>
      </form>
    </main>
  );
}

export default SignIn;
