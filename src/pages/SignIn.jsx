import React, { useContext, useState } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import {
  doSignInWithEmailAndPassword,
  doPasswordReset,
} from "../firebase/FirebaseFunctions";

function SignIn() {
  const { currentUser } = useContext(AuthContext);
  const [error, setError] = useState("");
  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    let { email, password } = event.target.elements;

    try {
      await doSignInWithEmailAndPassword(email.value, password.value);
    } catch (error) {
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
  if (currentUser) {
    return <Navigate to="/dashboard" />;
  }
  return (
    <main>
      <h1>Sign In</h1>

      {error && <p className="error">{error}</p>}

      <form className="auth-form" onSubmit={handleLogin}>
        <label>
          Email
          <input
            name="email"
            id="email"
            type="email"
            placeholder="Email"
            required
          />
        </label>
        <br />
        <label>
          Password
          <input
            name="password"
            type="password"
            placeholder="Password"
            required
          />
        </label>
        <br />
        <button className="button" type="submit">
          Sign In
        </button>
        <button
          type="button"
          className="forgotPassword"
          onClick={passwordReset}
        >
          Forgot Password?
        </button>
      </form>
    </main>
  );
}

export default SignIn;
