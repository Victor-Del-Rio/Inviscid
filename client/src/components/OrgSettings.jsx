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
        <div className="flex flex-col gap-[16px] text-left">
            <h3 className="text-lg font-semibold text-[#67e8f9]">Organization Settings</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
                <div className="flex flex-col gap-[6px]">
                    <label htmlFor="org-name-input" className="text-sm font-medium text-[#67e8f9]">Organization Name</label>
                    <input
                        id="org-name-input"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="box-border w-full rounded-md border border-gray-700 bg-[#0b1220] px-3 py-2 text-[#f1f5f9] focus:border-[#67e8f9] focus:outline-none" />
                </div>
                <label className="flex w-fit cursor-pointer items-center gap-[10px] text-sm text-[#f1f5f9]">
                    <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => setIsPublic(e.target.checked)}
                        className="h-4 w-4 cursor-pointer accent-[#67e8f9]" />
                    Public Organization
                </label>
                {saveError && <p className="text-sm text-[#F78672]">Error: {saveError}</p>}
                {saveSuccess && <p className="text-sm text-green-400">Organization settings updated.</p>}
                <button
                    type="submit"
                    disabled={saving}
                    className="w-fit rounded-md bg-[#67e8f9] px-4 py-2 font-semibold text-[#0b1220] hover:bg-[#22d3ee] disabled:cursor-not-allowed disabled:opacity-50" >
                    {saving ? "Saving..." : "Save Settings"}
                </button>
            </form>
        </div>
    );
};

export default OrgSettings;