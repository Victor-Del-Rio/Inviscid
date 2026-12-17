import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import SignOutButton from "./SignOut";

const Navigation = () => {
  const { currentUser } = useContext(AuthContext);
  return <div>{currentUser ? <NavigationAuth /> : <NavigationNonAuth />}</div>;
};

const NavigationAuth = () => {
  return (
    <nav>
      <ul className="flex items-center list-none gap-[30px] p-0 m-0">
        <li className="rounded-md">
          <NavLink
            to="/"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            Home
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/dashboard"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            Dashboard
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/public"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            See Public Orgs
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/quickcheck"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            Quick Check URL
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/account"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            My Account
          </NavLink>
        </li>
        <li className="rounded-md">
          <SignOutButton />
        </li>
      </ul>
    </nav>
  );
};

const NavigationNonAuth = () => {
  return (
    <nav>
      <ul className="flex items-center list-none gap-[30px] p-0 m-0">
        <li className="rounded-md">
          <NavLink
            to="/"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            Home
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/signin"
            className="flex rounded-md border border-[gray] bg-[#67e8f9] p-2 font-bold text-[#2c2b2b] no-underline hover:bg-[#5cd0df]"
          >
            Sign In
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/signup"
            className="flex rounded-md border border-[gray] bg-[#67e8f9] p-2 font-bold text-[#2c2b2b] no-underline hover:bg-[#5cd0df]"
          >
            Sign Up
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/public"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            See Public Orgs
          </NavLink>
        </li>
        <li className="rounded-md">
          <NavLink
            to="/quickcheck"
            className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
          >
            Quick Check URL
          </NavLink>
        </li>
      </ul>
    </nav>
  );
};

export default Navigation;
