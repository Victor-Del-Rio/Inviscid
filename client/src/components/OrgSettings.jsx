import { useEffect, useState } from "react";

const OrgSettings = ({ org, onOrgUpdated }) => {
    const [name, setName] = useState("");
    const [isPublic, setIsPublic] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [saveSuccess, setSaveSuccess] = useState(false);

    useEffect(() => {
        if (!org) return;
        setName(org.name || "");
        setIsPublic(Boolean(org.isPublic));
    }, [org]);

    if (!org) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setSaveError(null);
        setSaveSuccess(false);

        const payload = {};
        if (name.trim() !== org.name) {
            payload.name = name.trim();
        }
        if (Boolean(isPublic) !== Boolean(org.isPublic)) {
            payload.isPublic = Boolean(isPublic);
        }

        if (Object.keys(payload).length === 0) {
            setSaveError("No changes were provided.");
            setSaving(false);
            return;
        }

        try {
            const response = await fetch(`/api/orgs/${org._id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Update org settings error:", data);
                throw data.error || "Failed to update organization settings";
            }

            const updatedOrg = data.org || data.data || data;
            if (updatedOrg && typeof updatedOrg === "object" && onOrgUpdated) {
                onOrgUpdated(updatedOrg);
            }
            setSaveSuccess(true);
        } catch (err) {
            setSaveError(err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div>
            <h3>Organization Settings</h3>
            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="org-name-input">Organization Name</label>
                    <input
                        id="org-name-input"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
                <div>
                    <label>
                        <input
                            type="checkbox"
                            checked={isPublic}
                            onChange={(e) => setIsPublic(e.target.checked)}
                        />
                        Public Organization
                    </label>
                </div>
                {saveError && <p>Error: {saveError}</p>}
                {saveSuccess && <p>Organization settings updated.</p>}
                <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Settings"}
                </button>
            </form>
        </div>
    );
};

export default OrgSettings;