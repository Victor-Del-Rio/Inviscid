import React, { useState, useEffect } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
export const AuthContext = React.createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const confirmSession = async (user) => {
    const response = await fetch("/api/auth/me", {
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Unable to verify session.");
    }

    const data = await response.json();

    if (data.user.uid !== user.uid || getAuth().currentUser !== user) {
      throw new Error("Session does not match the user.");
    }

    setCurrentUser(user);
  };

  useEffect(() => {
    let firstLoad = true;

    let myListener = onAuthStateChanged(getAuth(), async (user) => {
      const restore = firstLoad;
      firstLoad = false;

      if (restore && user) {
        try {
          await confirmSession(user);
        } catch {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser((previous) => (previous === user ? previous : null));
      }

      setLoadingUser(false);
    });

    return () => {
      if (myListener) myListener();
    };
  }, []);

  if (loadingUser) {
    return (
      <div>
        <h1>Loading...</h1>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ currentUser, confirmSession }}>
      {children}
    </AuthContext.Provider>
  );
};
