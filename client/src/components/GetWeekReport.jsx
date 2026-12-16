import { useState } from "react";

const GetWeekReport = ({ orgId, range = 7 }) => {
    const [downloading, setDownloading] = useState(false);
    const [error, setError] = useState(null);

    const handleDownload = async () => {
        if (!orgId) return;

        try {
            setDownloading(true);
            setError(null);

            const response = await fetch(`/api/orgs/${orgId}/reports/download?days=${range}`);
            if (!response.ok) {
                let message = `Failed to fetch downloads with date range ${range}`;
                try {
                    const errData = await response.json();
                    if (errData?.error) {
                        message = errData.error;
                    }
                } catch (_) {}
                throw message;
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `org-${orgId}-${range}-day-report.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(err);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div>
            <button
                type="button"
                onClick={handleDownload}
                disabled={downloading || !orgId}
            >
                {downloading ? "Downloading..." : `Download ${range}-Day Report (PDF)`}
            </button>
            {error && <p>Error: {error}</p>}
        </div>
    );
};

export default GetWeekReport;