import { Suspense } from "react";
import SaleBill from "./SaleBill";

export default function SalePage({ params }) {
  return <Suspense fallback={<p>Loading invoice...</p>}><SaleBill params={params} /></Suspense>;
}
