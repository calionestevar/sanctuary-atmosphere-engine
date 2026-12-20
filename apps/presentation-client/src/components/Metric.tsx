interface MetricProps {
  label: string;
  value: string;
}

export function Metric({ label, value }: MetricProps) {
  return (
    <div>
      <div
        style={{
          color: "#b6cdb9",
          fontFamily: "system-ui",
          fontSize: ".7rem",
          letterSpacing: ".08em",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: ".4rem",
          fontSize: "1.65rem",
          textTransform: "capitalize",
        }}
      >
        {value}
      </div>
    </div>
  );
}
