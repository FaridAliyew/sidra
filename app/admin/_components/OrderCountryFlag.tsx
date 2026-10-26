import { CountryFlag } from "./PhoneCountrySelect";

export function OrderCountryFlag({ code }: { code: string }) {
  if (["TR", "GB", "US"].includes(code)) return <span aria-label={code} role="img"><CountryFlag code={code} /></span>;
  const horizontal = ["DE", "AE"].includes(code);
  const colors = code === "DE" ? ["#222", "#df323b", "#ffcf3b"] : code === "IT" ? ["#139456", "#fff", "#e64443"] : code === "FR" ? ["#2358a3", "#fff", "#e64443"] : ["#179253", "#fff", "#222"];
  return <svg width="18" height="12" viewBox="0 0 30 20" role="img" aria-label={code}>{colors.map((fill, i) => <rect key={i} x={horizontal ? 0 : i * 10} y={horizontal ? i * 20 / 3 : 0} width={horizontal ? 30 : 10} height={horizontal ? 20 / 3 : 20} fill={fill} />)}{code === "AE" && <path fill="#e7353a" d="M0 0h8v20H0z" />}</svg>;
}
