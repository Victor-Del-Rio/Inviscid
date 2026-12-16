import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import {
  doPasswordReset,
  doUpdateDisplayName,
  doSignOut,
} from "../firebase/FirebaseFunctions";

function Account() {
  const { currentUser } = useContext(AuthContext);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { displayName } = event.target.elements;
    const username = displayName.value.trim();

    if (!username) {
      setError("Please enter a username.");
      return;
    }

    if (username === (currentUser.displayName || "").trim()) {
      setError("Your new username must be different from your current one.");
      return;
    }

    setError("");
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: username }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Unable to update username.");
        return;
      }

      await doUpdateDisplayName(username);
      displayName.value = username;
      alert("Your username has been updated!");
    } catch {
      setError("Unable to update username.");
    }
  };

  const passwordReset = async () => {
    setError("");
    try {
      await doPasswordReset(currentUser.email);
      alert("Check your email for a password reset link.");
    } catch {
      setError("Unable to send password reset email.");
    }
  };

  const deleteAccount = async () => {
    setError("");

    try {
      const response = await fetch("/api/auth/me", {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Unable to delete account.");
        return;
      }

      await doSignOut();
      alert("Your account has been deleted.");
    } catch {
      setError("Unable to complete account deletion.");
    }
  };

  return (
    <main>
      <h1>My Account</h1>
      {error && (
        <p className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-[12px] mx-auto w-[300px]">
          {error}
        </p>
      )}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col items-center mx-auto max-w-[300px] gap-[20px] rounded-lg border border-[gray] bg-[#111f3d] p-[20px]"
      >
        <p className="flex w-[250px] flex-col text-left mb-[24px]">
          <span className="mb-[12px] font-bold">Email</span>
          {currentUser.email}
        </p>
        <label className="flex w-[250px] flex-col font-bold">
          <span className="mb-[12px] text-left">Username</span>
          <input
            className="h-[30px] rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[gray]"
            name="displayName"
            type="text"
            defaultValue={currentUser.displayName || ""}
            required
          />
        </label>
        <button
          className="w-[250px] rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df]"
          type="submit"
        >
          Save Changes
        </button>
        {currentUser.providerData[0].providerId === "password" && (
          <button
            className="w-[250px] rounded-lg border-none bg-[#111f3d] p-[8px] text-[#67e8f9]"
            type="button"
            onClick={passwordReset}
          >
            Send Password Reset Email
          </button>
        )}
        {!confirmDelete && (
          <button
            type="button"
            className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto w-[250px] font-bold"
            onClick={() => setConfirmDelete(true)}
          >
            Delete Account
          </button>
        )}

        {confirmDelete && (
          <>
            <p className="text-[#F78672]">
              Are you sure you would like to delete your account? Your data will
              be permanently deleted from our system.
            </p>

            <button
              type="button"
              className="bg-[#5C0F06] text-[#F78672] rounded-lg border border-[gray] p-3 mx-auto w-[300px] font-bold"
              onClick={deleteAccount}
            >
              Confirm Deletion
            </button>

            <button
              type="button"
              className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047] active"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </>
        )}
      </form>
    </main>
  );
}

export default Account;
