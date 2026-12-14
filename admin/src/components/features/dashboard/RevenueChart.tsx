import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export interface RevenueItem {
  date: string;
  revenue: number;
}

interface RevenueChartProps {
  data: RevenueItem[];
}

const formatVND = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (date: string) => {
  const [year, month, day] = date.split("-");
  return `${day}/${month}`;
};

export const RevenueChart = ({ data }: RevenueChartProps) => {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e2e8f0"
          />

          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#64748b" }}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#64748b" }}
            tickFormatter={(value) =>
              `${(Number(value) / 1000000).toFixed(0)}M`
            }
          />

          <Tooltip
            labelFormatter={(label) => `Ngày ${formatDate(String(label))}`}
            formatter={(value) => [formatVND(Number(value)), "Doanh thu"]}
          />

          <Area
            type="monotone"
            dataKey="revenue"
            name="Doanh thu"
            stroke="#2563eb"
            strokeWidth={3}
            fill="url(#revenueGradient)"
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
