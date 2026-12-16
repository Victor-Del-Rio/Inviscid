import { useEffect, useState } from "react";

const NotificationConfig = ({ orgId }) => {
    const [notificationConfig, setNotificationConfig] = useState(null);
    const [emailEnabled, setEmailEnabled] = useState(false);
    const [emailAddresses, setEmailAddresses] = useState([]);
    const [newEmail, setNewEmail] = useState("");
    const [slackWebhookUrl, setSlackWebhookUrl] = useState("");
    const [discordWebhookUrl, setDiscordWebhookUrl] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [saveSuccess, setSaveSuccess] = useState(false);

    const applyConfigState = (config) => {
        setNotificationConfig(config);
        setEmailEnabled(Boolean(config?.email));
        setEmailAddresses(Array.isArray(config?.emailAddresses) ? config.emailAddresses : []);
        setSlackWebhookUrl(config?.slackWebhookUrl || "");
        setDiscordWebhookUrl(config?.discordWebhookUrl || "");
    };

    useEffect(() => {
        if (!orgId) return;

        const fetchNotifConfigs = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/orgs/${orgId}/notifications`);

                const data = await response.json();
                if (!response.ok) {
                    console.log("Notifications error:", data);
                    throw data.error || "Failed to fetch notification settings";
                }

                const configData = data.data || data;
                applyConfigState(configData);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchNotifConfigs();
    }, [orgId]);

    const handleAddEmail = () => {
        const trimmed = newEmail.trim().toLowerCase();
        if (!trimmed) return;
        if (!emailAddresses.includes(trimmed)) {
            setEmailAddresses([...emailAddresses, trimmed]);
        }
        setNewEmail("");
    };

    const handleEmailChange = (index, value) => {
        const updated = emailAddresses.map((addr, idx) => (idx === index ? value : addr));
        setEmailAddresses(updated);
    };

    const handleRemoveEmail = (index) => {
        const updated = emailAddresses.filter((_, idx) => idx !== index);
        setEmailAddresses(updated);
    };

    const handleRemoveSlackWebhook = () => {
        setSlackWebhookUrl("");
    };

    const handleRemoveDiscordWebhook = () => {
        setDiscordWebhookUrl("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setSaveError(null);
        setSaveSuccess(false);

        const cleanedEmails = emailAddresses
            .map((addr) => addr.trim().toLowerCase())
            .filter((addr) => addr.length > 0);

        const payload = {
            email: emailEnabled,
            emailAddresses: cleanedEmails,
            slackWebhookUrl: slackWebhookUrl.trim() ? slackWebhookUrl.trim() : null,
            discordWebhookUrl: discordWebhookUrl.trim() ? discordWebhookUrl.trim() : null
        };

        try {
            const response = await fetch(`/api/orgs/${orgId}/notifications`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Update notifications error:", data);
                throw data.error || "Failed to update notification settings";
            }

            const updatedConfig = data.data || data;
            applyConfigState(updatedConfig);
            setSaveSuccess(true);
        } catch (err) {
            setSaveError(err);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p>Loading organization...</p>;
    if (error) return <p>Error: {error}</p>;

    return (
        <div>
            <h3>Notification Settings</h3>

            {notificationConfig && (
                <div>
                    <p>Current Email Notifications: {notificationConfig.email ? "Enabled" : "Disabled"}</p>
                    <p>
                        Current Email Addresses:{" "}
                        {Array.isArray(notificationConfig.emailAddresses) && notificationConfig.emailAddresses.length > 0
                            ? notificationConfig.emailAddresses.join(", ")
                            : "None"}
                    </p>
                    <p>Current Slack Webhook: {notificationConfig.slackWebhookUrl || "Not configured"}</p>
                    <p>Current Discord Webhook: {notificationConfig.discordWebhookUrl || "Not configured"}</p>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div>
                    <label>
                        <input
                            type="checkbox"
                            checked={emailEnabled}
                            onChange={(e) => setEmailEnabled(e.target.checked)}
                        />
                        Enable Email Notifications
                    </label>
                </div>

                <div>
                    <h4>Email Addresses</h4>
                    <div>
                        <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            placeholder="Add email address"
                        />
                        <button type="button" onClick={handleAddEmail}>
                            Add Email
                        </button>
                    </div>

                    {emailAddresses.length === 0 ? (
                        <p>No email addresses configured.</p>
                    ) : (
                        <ul>
                            {emailAddresses.map((addr, index) => (
                                <li key={index}>
                                    <input
                                        type="email"
                                        value={addr}
                                        onChange={(e) => handleEmailChange(index, e.target.value)}
                                    />
                                    <button type="button" onClick={() => handleRemoveEmail(index)}>
                                        Remove
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div>
                    <h4>Slack Webhook</h4>
                    <label htmlFor="slack-webhook-input">Slack Webhook URL</label>
                    <input
                        id="slack-webhook-input"
                        type="url"
                        value={slackWebhookUrl}
                        onChange={(e) => setSlackWebhookUrl(e.target.value)}
                        placeholder="https://hooks.slack.com/services/..."
                    />
                    {slackWebhookUrl && (
                        <button type="button" onClick={handleRemoveSlackWebhook}>
                            Remove Slack Webhook
                        </button>
                    )}
                </div>

                <div>
                    <h4>Discord Webhook</h4>
                    <label htmlFor="discord-webhook-input">Discord Webhook URL</label>
                    <input
                        id="discord-webhook-input"
                        type="url"
                        value={discordWebhookUrl}
                        onChange={(e) => setDiscordWebhookUrl(e.target.value)}
                        placeholder="https://discord.com/api/webhooks/..."
                    />
                    {discordWebhookUrl && (
                        <button type="button" onClick={handleRemoveDiscordWebhook}>
                            Remove Discord Webhook
                        </button>
                    )}
                </div>

                {saveError && <p>Error: {saveError}</p>}
                {saveSuccess && <p>Notification settings saved.</p>}

                <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Notification Settings"}
                </button>
            </form>
        </div>
    );
};

export default NotificationConfig;