import { redirect } from "next/navigation";

export default function SellerLoginPage() {
  redirect("/login?next=%2Fseller%2Fdashboard");
}
