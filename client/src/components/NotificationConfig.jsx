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
    setEmailAddresses(
      Array.isArray(config?.emailAddresses) ? config.emailAddresses : [],
    );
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
    const updated = emailAddresses.map((addr, idx) =>
      idx === index ? value : addr,
    );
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
      discordWebhookUrl: discordWebhookUrl.trim()
        ? discordWebhookUrl.trim()
        : null,
    };

    try {
      const response = await fetch(`/api/orgs/${orgId}/notifications`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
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
          <p>
            Current Email Notifications:{" "}
            {notificationConfig.email ? "Enabled" : "Disabled"}
          </p>
          <p>
            Current Email Addresses:{" "}
            {Array.isArray(notificationConfig.emailAddresses) &&
            notificationConfig.emailAddresses.length > 0
              ? notificationConfig.emailAddresses.join(", ")
              : "None"}
          </p>
          <p>
            Current Slack Webhook:{" "}
            {notificationConfig.slackWebhookUrl || "Not configured"}
          </p>
          <p>
            Current Discord Webhook:{" "}
            {notificationConfig.discordWebhookUrl || "Not configured"}
          </p>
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
                  <button
                    type="button"
                    onClick={() => handleRemoveEmail(index)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

    if (loading) return <p className="text-[#67e8f9]">Loading organization...</p>;
    if (error) return <p className="text-[#F78672]">Error: {error}</p>;

    return (
        <div className="text-left">
            <h3 className="mb-4 text-xl font-bold text-[#67e8f9]">Notification Settings</h3>

            {notificationConfig && (
                <div className="mb-6 rounded-md border border-gray-700 bg-[#0b1220] px-4">
                    {[
                        ["Email Notifications", notificationConfig.email ? "Enabled" : "Disabled"],
                        ["Email Addresses", Array.isArray(notificationConfig.emailAddresses) && notificationConfig.emailAddresses.length > 0
                            ? notificationConfig.emailAddresses.join(", ")
                            : "None"],
                        ["Slack Webhook", notificationConfig.slackWebhookUrl || "Not configured"],
                        ["Discord Webhook", notificationConfig.discordWebhookUrl || "Not configured"]
                    ].map(([label, value], index) => (
                        <div key={label} className={`flex items-center justify-between gap-4 py-3 ${index !== 3 ? "border-b border-gray-700" : ""}`}>
                            <span className="font-semibold text-[#67e8f9]">{label}</span>
                            <span className="break-all text-right text-[#f1f5f9]">{value}</span>
                        </div>
                    ))}
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-4 rounded-md border border-gray-700 bg-[#0b1220] p-4">
                    <label htmlFor="email-enabled" className="font-semibold text-[#f1f5f9]">
                        Enable Email Notifications
                    </label>
                    <input
                        id="email-enabled"
                        type="checkbox"
                        checked={emailEnabled}
                        onChange={(e) => setEmailEnabled(e.target.checked)}
                        className="h-5 w-5 accent-[#67e8f9]"
                    />
                </div>

                <div className="flex flex-col gap-3 rounded-md border border-gray-700 bg-[#0b1220] p-4">
                    <h4 className="font-bold text-[#67e8f9]">Email Addresses</h4>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                            type="email"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            placeholder="Add email address"
                            className="min-w-0 flex-1 rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none" />
                        <button
                            type="button"
                            onClick={handleAddEmail}
                            className="w-fit rounded-md border border-gray-600 bg-[#0f1a2f] px-4 py-2 font-bold text-[#67e8f9] hover:bg-[#243047]" >
                            Add Email
                        </button>
                    </div>

                    {emailAddresses.length === 0 ? ( <p className="text-sm text-gray-400">No email addresses configured.</p> ) : (
                        <ul className="flex flex-col gap-3">
                            {emailAddresses.map((addr, index) => (
                                <li key={index} className="flex flex-col gap-2 border-b border-gray-700 pb-3 last:border-b-0 sm:flex-row sm:items-center">
                                    <input
                                        type="email"
                                        value={addr}
                                        onChange={(e) => handleEmailChange(index, e.target.value)}
                                        className="min-w-0 flex-1 rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] focus:border-[#67e8f9] focus:outline-none" />
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveEmail(index)}
                                        className="w-fit rounded-md border border-red-700 bg-[#5C0F06] px-3 py-1.5 font-semibold text-[#F78672] hover:bg-red-950" >
                                        Remove
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex flex-col gap-3 rounded-md border border-gray-700 bg-[#0b1220] p-4">
                    <h4 className="font-bold text-[#67e8f9]">Slack Webhook</h4>
                    <div className="flex flex-col gap-2">
                        <label htmlFor="slack-webhook-input" className="text-sm font-semibold text-[#f1f5f9]">
                            Slack Webhook URL
                        </label>
                        <input
                            id="slack-webhook-input"
                            type="url"
                            value={slackWebhookUrl}
                            onChange={(e) => setSlackWebhookUrl(e.target.value)}
                            placeholder="https://hooks.slack.com/services/..."
                            className="w-full rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none" />
                    </div>
                    {slackWebhookUrl && (
                        <button
                            type="button"
                            onClick={handleRemoveSlackWebhook}
                            className="w-fit rounded-md border border-red-700 bg-[#5C0F06] px-3 py-1.5 font-semibold text-[#F78672] hover:bg-red-950">
                            Remove Slack Webhook
                        </button>
                    )}
                </div>

                <div className="flex flex-col gap-3 rounded-md border border-gray-700 bg-[#0b1220] p-4">
                    <h4 className="font-bold text-[#67e8f9]">Discord Webhook</h4>
                    <div className="flex flex-col gap-2">
                        <label htmlFor="discord-webhook-input" className="text-sm font-semibold text-[#f1f5f9]">
                            Discord Webhook URL
                        </label>
                        <input
                            id="discord-webhook-input"
                            type="url"
                            value={discordWebhookUrl}
                            onChange={(e) => setDiscordWebhookUrl(e.target.value)}
                            placeholder="https://discord.com/api/webhooks/..."
                            className="w-full rounded-md border border-gray-600 bg-[#0f1a2f] p-2 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none" />
                    </div>
                    {discordWebhookUrl && (
                        <button
                            type="button"
                            onClick={handleRemoveDiscordWebhook}
                            className="w-fit rounded-md border border-red-700 bg-[#5C0F06] px-3 py-1.5 font-semibold text-[#F78672] hover:bg-red-950">
                            Remove Discord Webhook
                        </button>
                    )}
                </div>

                {saveError && <p className="text-sm text-[#F78672]">Error: {saveError}</p>}
                {saveSuccess && <p className="text-sm text-green-400">Notification settings saved.</p>}

                <button
                    type="submit"
                    disabled={saving}
                    className="w-fit rounded-md border border-gray-600 bg-[#0f1a2f] px-4 py-2 font-bold text-[#67e8f9] hover:bg-[#243047] disabled:cursor-not-allowed disabled:opacity-50" >
                    {saving ? "Saving..." : "Save Notification Settings"}
                </button>
            </form>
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
