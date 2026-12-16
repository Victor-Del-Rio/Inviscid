
import { useState } from "react";

function CreateOrganization({ onCreate, disabled }) {
    const [orgName, setOrgName] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        const created = await onCreate(orgName);
        if (created) { setOrgName(""); }
    };

    return (
        <section>
            <h2>Create Organization</h2>

            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Organization name"
                    maxLength={50}
                    required
                />
                <button type="submit" disabled={disabled}>
                    Create Organization
                </button>
            </form>
        </section>
    );
}

export default CreateOrganization;
