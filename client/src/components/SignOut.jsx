import { doSignOut } from "../firebase/FirebaseFunctions";

const SignOutButton = () => {
  return (
    <button
      className="flex rounded-md border border-[gray] bg-[#0f1a2f] p-2 font-bold text-[#67e8f9] no-underline hover:bg-[#243047]"
      onClick={doSignOut}
    >
      Sign Out
    </button>
  );
};

export default SignOutButton;
