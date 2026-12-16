import { useContext, useState } from "react";
import { Navigate } from "react-router-dom";
import { doCreateUserWithEmailAndPassword } from "../firebase/FirebaseFunctions";
import { AuthContext } from "../context/AuthContext";
import { getAuth } from "firebase/auth";

function SignUp() {
  const { currentUser, confirmSession } = useContext(AuthContext);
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

      const data = await response.json();
      if (!response.ok) {
        throw data.error || "Failed to create backend session";
      }
      await confirmSession(user);
    } catch (error) {
      setError(error.message || "Unable to sign up.");
    }
  };

  if (currentUser) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <main>
      <h1>Sign up</h1>

      {error && (
        <p className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto w-[300px]">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSignUp}
        className="flex flex-col items-center mx-auto w-[300px] gap-[20px] rounded-lg border border-[gray] bg-[#111f3d] p-[20px]"
      >
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">Username</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            name="displayName"
            type="text"
            placeholder="Username"
            required
          />
        </label>
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">Email</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            name="email"
            type="email"
            placeholder="Email"
            required
          />
        </label>
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">Password</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            id="passwordOne"
            name="passwordOne"
            type="password"
            placeholder="Password"
            required
          />
        </label>
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] w-[150px] text-left">
            Confirm Password
          </span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            id="passwordTwo"
            name="passwordTwo"
            type="password"
            placeholder="Confirm Password"
            required
          />
        </label>
        <button
          className="w-[250px] rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df]"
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
