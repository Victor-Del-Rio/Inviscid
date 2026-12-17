import { useState } from "react";

function CreateOrganization({ onCreate, disabled }) {
  const [orgName, setOrgName] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const created = await onCreate(orgName);
    if (created) {
      setOrgName("");
    }
  };

  return (
    <section className="rounded-lg border border-[gray] bg-[#111f3d] p-[20px]">
      <h2 className="mt-0">Create Organization</h2>
      <form
        className="flex flex-wrap justify-center items-center gap-[15px]"
        onSubmit={handleSubmit}
      >
        <input
          type="text"
          value={orgName}
          className="h-[30px] w-[250px] max-w-full rounded-lg border border-[gray] bg-[#0b1220] p-[5px] text-[#f1f5f9] placeholder:text-[gray]"
          onChange={(e) => setOrgName(e.target.value)}
          placeholder="Organization name"
          maxLength={50}
          required
        />
        <button
          type="submit"
          disabled={disabled}
          className="rounded-lg border border-[gray] bg-[#67e8f9] p-[8px] font-bold text-[#2c2b2b] hover:bg-[#5cd0df]"
        >
          Create Organization
        </button>
      </form>
    </section>
  );
}

export default CreateOrganization;
