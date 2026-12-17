interface ZoneLinkProps {
  href: string;
  label: string;
}

export function ZoneLink({ href, label }: ZoneLinkProps) {
  return (
    <a
      href={href}
      style={{
        display: "inline-block",
        padding: ".75rem 1rem",
        border: "1px solid #77927b",
        borderRadius: 999,
        color: "#edf4ed",
        textDecoration: "none",
        background: "rgba(8, 24, 17, .3)",
      }}
    >
      {label}
    </a>
  );
}
