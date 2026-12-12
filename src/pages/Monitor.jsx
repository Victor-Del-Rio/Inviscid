import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import LoggedInMonitoring from "../components/LoggedInMonitoring.jsx"
import LoggedOutMonitoring from "../components/LoggedOutMonitoring.jsx"

const Monitor = () => {
    const { currentUser } = useContext(AuthContext);
    
    if (currentUser) {
        console.log("Currently in logged in monitoring")
        return <LoggedInMonitoring />
    } else {
        console.log("Currently in logged out monitoring")
        return <LoggedOutMonitoring />
    }

}

export default Monitor;