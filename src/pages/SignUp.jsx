import React, { useContext, useState } from "react";
import { Navigate } from "react-router-dom";
import { doCreateUserWithEmailAndPassword } from "../firebase/FirebaseFunctions";
import { AuthContext } from "../context/AuthContext";

function SignUp() {
  const { currentUser } = useContext(AuthContext);
  const [error, setError] = useState("");
  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");
    const { displayName, email, passwordOne, passwordTwo } = e.target.elements;
    if (passwordOne.value !== passwordTwo.value) {
      setError("Passwords do not match");
      return false;
    }

    try {
      await doCreateUserWithEmailAndPassword(
        email.value,
        passwordOne.value,
        displayName.value,
      );
    } catch (error) {
      setError(error.message);
    }
  };

  if (currentUser) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <main>
      <h1>Sign up</h1>

      {error && <p className="error">{error}</p>}

      <form onSubmit={handleSignUp} className="auth-form">
        <label>
          Name
          <input
            name="displayName"
            type="text"
            placeholder="Username"
            required
          />
        </label>
        <br />
        <label>
          Email
          <input name="email" type="email" placeholder="Email" required />
        </label>
        <br />
        <label>
          Password
          <input
            id="passwordOne"
            name="passwordOne"
            type="password"
            placeholder="Password"
            required
          />
        </label>
        <br />
        <label>
          Confirm Password
          <input
            id="passwordTwo"
            name="passwordTwo"
            type="password"
            placeholder="Confirm Password"
            required
          />
        </label>
        <br />
        <button
          className="button"
          id="submitButton"
          name="submitButton"
          type="submit"
        >
          Sign Up
        </button>
      </form>
    </main>
  );
}

export default SignUp;
