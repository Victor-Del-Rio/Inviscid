import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import LoggedInMonitoring from "../components/LoggedInMonitoring.jsx"
import LoggedOutMonitoring from "../components/LoggedOutMonitoring.jsx"
import { useParams } from "react-router-dom";

const Monitor = () => {
    const { currentUser } = useContext(AuthContext);
    const { id } = useParams();

    if (currentUser) {
        console.log("Currently in logged in monitoring")
        return <LoggedInMonitoring />
    } else {
        console.log("Currently in logged out monitoring")
        return <LoggedOutMonitoring monitorId={id} />
    }

}

export default Monitor;