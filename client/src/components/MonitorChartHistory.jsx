import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

const MonitorChartHistory = ({ points }) => {
    const chartData = points.map((point) => ({
        time: new Date(point.evaluatedAt).getTime(),
        responseTime: point.responseTimeMs
    }));

    return (
        <div>
            <h2>Response Time History</h2>

            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                        dataKey="time"
                        type="number"
                        scale="time"
                        domain={["dataMin", "dataMax"]}
                        tickFormatter={(time) => new Date(time).toLocaleTimeString()} />
                    <YAxis unit=" ms" />
                    <Tooltip
                        labelFormatter={(time) => new Date(time).toLocaleString()}
                        formatter={(value) => [`${value} ms`, "Response Time"]} />
                    <Line
                        type="monotone"
                        dataKey="responseTime"
                        stroke="#3b82f6"
                        dot={false}
                        connectNulls={false} />
                </LineChart>
            </ResponsiveContainer>
            
        </div>
    );
};

export default MonitorChartHistory;
