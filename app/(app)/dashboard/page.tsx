import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { CreateWorkspace, OwnerFab } from "@/components/workspace";
import { getTenant } from "@/lib/supabase/server";
import { MyPlans } from "@/components/my-plans";

export const metadata: Metadata = { title: "Quality Dashboard" };

export default async function Page() {
  const { supabase, companyId } = await getTenant();
  if (!companyId) return <><CreateWorkspace /><MyPlans /></>;
  const since = new Date(Date.now() - 90 * 864e5).toISOString();
  const [ins, ncrs, ms, plants, owner] = await Promise.all([
    supabase.from("inspections").select("created_at,inspected_qty,defect_qty,passed,shift,plant_id,line_id").gte("created_at", since),
    supabase.from("ncrs").select("defect_code,cost,status,created_at").gte("created_at", since),
    supabase.from("measurements").select("characteristic,value,lsl,usl,subgroup").gte("measured_at", since).order("measured_at").limit(500),
    supabase.from("plants").select("id,name"),
    supabase.rpc("is_owner", { cid: companyId }), // owner + confirmed email, evaluated in the database
  ]);
  return (
    <>
      <Dashboard inspections={ins.data ?? []} ncrs={ncrs.data ?? []} measurements={ms.data ?? []} plants={plants.data ?? []} />
      <MyPlans />
      {owner.data === true && <OwnerFab />}
    </>
  );
}
