import { useState } from "react";

const QuickCheck = () => {
    const [url, setUrl] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleQuickCheck = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await fetch("/api/checks/quick", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: url.trim() })
            });

            const data = await response.json();
            if (!response.ok) {
                console.log("Quick check error:", data);
                throw data.error?.message || "Failed to perform quick check";
            }

            setResult(data);
        } catch (err) {
            setError(err);
        } finally { setLoading(false); }
    };

    return (
        <main className="mx-auto flex max-w-[800px] flex-col gap-[20px] p-[20px]">
            <section className="rounded-lg border border-gray-700 bg-[#0f1a2f] p-6">
                <h1 className="mb-2 text-2xl font-bold text-[#67e8f9]">
                    URL Quick Check
                </h1>
                <p className="mb-6 text-gray-300">
                    Enter a website URL to perform a quick check.
                </p>

                <form onSubmit={handleQuickCheck} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                        <label htmlFor="quick-check-url" className="font-semibold text-[#f1f5f9]">
                            Website URL
                        </label>
                        <input
                            id="quick-check-url"
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://example.com"
                            required
                            className="rounded-md border border-gray-600 bg-[#0b1220] p-3 text-[#f1f5f9] placeholder:text-gray-400 focus:border-[#67e8f9] focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !url.trim()}
                        className="w-fit rounded-md border border-gray-600 bg-[#0f1a2f] px-5 py-2 font-bold text-[#67e8f9] hover:bg-[#243047] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? "Checking..." : "Run Quick Check"}
                    </button>
                </form>
            </section>

            {error && (
                <section className="rounded-lg border border-red-700 bg-[#5C0F06] p-4 text-[#F78672]">
                    <p className="font-semibold">Quick Check Failed</p>
                    <p>{String(error)}</p>
                </section>
            )}

            {result && (
                <section className="rounded-lg border border-gray-700 bg-[#0f1a2f] p-6 text-left">
                    <h2 className="mb-4 text-xl font-bold text-[#67e8f9]">
                        Quick Check Results
                    </h2>

                    <div className="flex flex-col divide-y divide-gray-700 rounded-md border border-gray-700 bg-[#0b1220] px-4">
                        {Object.entries(result).map(([key, value]) => (
                            <div key={key} className="flex items-center justify-between gap-4 py-3">
                                <span className="font-semibold text-[#67e8f9]">
                                    {key}
                                </span>
                                <span className="break-all text-right text-[#f1f5f9]">
                                    {value === null ? "N/A" : key === "checkedAt"
                                        ? new Date(value).toLocaleString()
                                        : String(value)}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
};

export default QuickCheck;